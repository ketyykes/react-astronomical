import { createProgram, getUniforms } from "@/lib/webgl/program";

type Vector = [number, number, number];
type Spot = [x: number, y: number];
type Color = [red: number, green: number, blue: number];

/** 太空中的透視鏡頭；位置的單位由各頁決定，和要畫的東西相同即可 */
export interface SpaceCamera {
  // 畫面右方、上方與朝向鏡頭的方向（ICRF 赤道座標），依序排成 9 個數字
  axes: number[];
  position: Vector;
  // 垂直方向的視角（度）
  field: number;
  // 鏡頭正對的方向在畫面上的位置（裁切空間）
  center: [number, number];
}

const DEGREE = Math.PI / 180;

/** 投影到畫面上（裁切空間）；在鏡頭後面時為 null */
export function projectToScreen(
  point: Vector,
  { axes, position, field, center }: SpaceCamera,
  aspect: number,
): { x: number; y: number; depth: number } | null {
  const away = point.map((value, axis) => value - position[axis]);
  const [x, y, z] = [0, 3, 6].map(
    (start) => away[0] * axes[start] + away[1] * axes[start + 1] + away[2] * axes[start + 2],
  );
  if (z > -1e-6) return null;
  const focal = 1 / Math.tan((field / 2) * DEGREE);
  return {
    x: center[0] + ((x / -z) * focal) / aspect,
    y: center[1] + (y / -z) * focal,
    depth: -z,
  };
}

const SCREEN_VERTEX = `#version 300 es
uniform vec2 uUnit;
out vec2 vSpot;
void main() {
  vec2 position = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  gl_Position = vec4(position, 0.0, 1.0);
  // 離畫面左下角的位置，單位是 CSS 像素
  vSpot = (position + 1.0) / uUnit;
}`;

// 太陽的光芒；光暈與光圈葉片造成的細長光芒是鏡頭的效果
const SUN_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
uniform vec2 uSpot;
uniform float uSize, uGlow;
out vec4 color;
void main() {
  vec2 off = vSpot - uSpot;
  float away = length(off);
  float core = 1.0 - smoothstep(uSize - 1.0, uSize + 1.0, away);
  float reach = max(uSize, 2.0) * uGlow;
  float glow = 0.85 * exp(-away / (reach * 1.6)) + 0.30 * exp(-away / (reach * 7.0)) + 0.10 * exp(-away / (reach * 26.0));
  float turn = atan(off.y, off.x);
  float rays = pow(abs(cos(turn * 3.0 + 0.35)), 60.0) * exp(-away / (reach * 9.0)) * 0.35;
  vec3 light = vec3(1.0, 0.93, 0.80) * (glow + rays) + vec3(1.0) * core;
  color = vec4(min(light, 1.0), 0.0);
}`;

const DOT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
uniform vec2 uSpot;
uniform float uSize;
uniform vec3 uColor;
out vec4 color;
void main() {
  float away = length(vSpot - uSpot);
  float core = 1.0 - smoothstep(uSize - 1.0, uSize + 0.5, away);
  color = vec4(uColor * (core + 0.55 * exp(-away / uSize)), core);
}`;

const LINE_VERTEX = `#version 300 es
// 裁切空間的位置、亮度，以及在線的哪一側（-1 到 1）
layout(location = 0) in vec4 aPoint;
out vec2 vLine;
void main() {
  gl_Position = vec4(aPoint.xy, 0.0, 1.0);
  vLine = aPoint.zw;
}`;

const LINE_FRAGMENT = `#version 300 es
precision mediump float;
in vec2 vLine;
uniform vec3 uColor;
out vec4 color;
void main() {
  float soft = 1.0 - smoothstep(0.35, 1.0, abs(vLine.y));
  color = vec4(uColor * soft * vLine.x, 0.0);
}`;

export interface SpaceFrame {
  camera: SpaceCamera;
  // 畫布的寬、高（CSS 像素）與每個 CSS 像素畫幾個點
  width: number;
  height: number;
  ratio: number;
}

/** 太空頁面共用的筆：太陽、光點與線。先等 programs 編譯完再呼叫 setUp；混色要設為直接相加不透明度的方式 */
export function createSpacePainter(gl: WebGL2RenderingContext) {
  const programs = [
    createProgram(gl, SCREEN_VERTEX, SUN_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, DOT_FRAGMENT),
    createProgram(gl, LINE_VERTEX, LINE_FRAGMENT),
  ];

  return {
    programs,
    setUp() {
      const [sun, dot, line] = programs.map((program) => ({
        program,
        ...getUniforms(gl, program, ["uUnit", "uSpot", "uSize", "uGlow", "uColor"]),
      }));
      const emptyArray = gl.createVertexArray();
      const lineArray = gl.createVertexArray();
      const lineBuffer = gl.createBuffer();
      gl.bindVertexArray(lineArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      return ({ camera, width, height, ratio }: SpaceFrame) => {
        const aspect = width / height;
        /** 在畫面上的位置（CSS 像素，由左下角起算）；在鏡頭後面時為 null */
        const getSpot = (point: Vector): Spot | null => {
          const at = projectToScreen(point, camera, aspect);
          return at && [((at.x + 1) / 2) * width, ((at.y + 1) / 2) * height];
        };
        /** 只畫中心周圍的正方形 */
        const fill = ([x, y]: Spot, reach: number) => {
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(
            Math.floor((x - reach) * ratio),
            Math.floor((y - reach) * ratio),
            Math.ceil(2 * reach * ratio),
            Math.ceil(2 * reach * ratio),
          );
          gl.bindVertexArray(emptyArray);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.disable(gl.SCISSOR_TEST);
        };
        const use = ({ program, uUnit, uSpot, uSize }: typeof sun, spot: Spot, size: number) => {
          gl.useProgram(program);
          gl.uniform2f(uUnit, 2 / width, 2 / height);
          gl.uniform2fv(uSpot, spot);
          gl.uniform1f(uSize, size);
        };

        return {
          getSpot,
          fill,
          /** size 是太陽本身的半徑（CSS 像素）；glow 是光芒的大小，1 是本身大小的比例 */
          drawSun(spot: Spot, size: number, glow = 1) {
            use(sun, spot, size);
            gl.uniform1f(sun.uGlow, glow);
            fill(spot, Math.max(size, 2) * glow * 110);
          },
          drawDot(spot: Spot, size: number, color: Color) {
            use(dot, spot, size);
            gl.uniform3fv(dot.uColor, color);
            fill(spot, size * 6);
          },
          /** 每一段畫成有寬度的長方形；getLevel 是亮度，0 就看不到。在鏡頭後面的地方斷開 */
          drawLine(
            points: Vector[],
            color: Color,
            getLevel: (index: number) => number,
            thickness = 2.4,
          ) {
            gl.useProgram(line.program);
            gl.uniform3fv(line.uColor, color);
            gl.bindVertexArray(lineArray);
            gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
            let strip: number[] = [];
            const flush = () => {
              if (strip.length > 8) {
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.DYNAMIC_DRAW);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, strip.length / 4);
              }
              strip = [];
            };
            const spots = points.map(getSpot);
            for (const [index, at] of spots.entries()) {
              if (!at) {
                flush();
                continue;
              }
              const before = spots[index - 1] ?? at;
              const after = spots[index + 1] ?? at;
              const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
              const length = Math.hypot(dx, dy) || 1;
              const [sideX, sideY] = [(-dy / length) * thickness, (dx / length) * thickness];
              const level = getLevel(index);
              for (const side of [1, -1]) {
                strip.push(
                  ((at[0] + side * sideX) / width) * 2 - 1,
                  ((at[1] + side * sideY) / height) * 2 - 1,
                  level,
                  side,
                );
              }
            }
            flush();
          },
        };
      };
    },
  };
}

export type SpacePainter = ReturnType<ReturnType<ReturnType<typeof createSpacePainter>["setUp"]>>;
