import { createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { EARTH_SURFACE } from "@/lib/webgl/earth-surface";
import { getAxes } from "@/lib/webgl/globe-view";
import { createProgram, getUniforms } from "@/lib/webgl/program";
import type { SpaceCamera, SpacePainter } from "@/lib/webgl/space-painter";

type Vector = [number, number, number];

const DEGREE = Math.PI / 180;

const SCREEN_VERTEX = `#version 300 es
uniform vec2 uUnit;
out vec2 vSpot;
void main() {
  vec2 position = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  gl_Position = vec4(position, 0.0, 1.0);
  // 離畫面左下角的位置，單位是 CSS 像素
  vSpot = (position + 1.0) / uUnit;
}`;

const PLAIN_DAYLIGHT = `float getDaylight(vec3 normal) { return 1.0; }`;

/** 地球：透視的視線與球面相交，再交給共用的著色；daylight 是 getDaylight 的 GLSL */
const getEarthFragment = (daylight: string) => `#version 300 es
${EARTH_SURFACE}
${daylight}
in vec2 vSpot;
uniform mat3 uView;
// 從鏡頭的位置正對地球時的三個方向（赤道座標）；uAxes 是同樣的方向換成隨地球轉動的座標
uniform mat3 uFace;
// 鏡頭的位置（地球半徑）
uniform vec3 uPosition;
// 焦距與每個 CSS 像素畫幾個點
uniform float uFocal, uRatio;
// 地面多亮，1 是平常的亮度
uniform float uGain;
// 鏡頭正對的方向在畫面上的位置
uniform vec2 uFront;
out vec4 color;

void main() {
  vec3 ray = normalize(uView * vec3(vSpot - uFront, -uFocal));
  float along = -dot(uPosition, ray);
  vec3 nearest = uPosition + along * ray;
  float radius = length(nearest);
  float pixel = along / (uFocal * uRatio);
  float cover = 1.0 - smoothstep(1.0 - pixel, 1.0, radius);
  // 大氣層在太空中看是薄薄一層，離得遠時至少留幾個像素
  float stretch = min(1.0, 0.022 / (pixel * 1.5));
  vec3 rim = vec3(nearest * uFace);
  vec3 light = getHalo(1.0 + max(0.0, radius - 1.0) * stretch, dot(uAxes * (rim / max(radius, 1e-4)), uSun));
  // 離得很遠時光暈比畫的範圍還寬，在邊緣之前淡出，才不會看到方框
  light *= 1.0 - smoothstep(0.4, 0.85, (radius - 1.0) / (0.5 + 8.0 * uRatio * pixel));
  if (cover > 0.0) {
    vec3 hit = nearest - sqrt(max(0.0, 1.0 - radius * radius)) * ray;
    // 貼圖的著色以平行投影計算，只需要表面那一點的方向
    vec2 disc = (hit * uFace).xy;
    light = mix(light, pow(getSurface(disc, getDaylight(uAxes * (hit * uFace))) * uGain, vec3(1.0 / 2.2)), cover);
  }
  color = vec4(min(light, 1.0), cover);
}`;

/** 隨地球轉動的座標：把赤道座標往西轉 spin 度 */
export function toEarthFixed([x, y, z]: Vector, spin: number): Vector {
  const angle = spin * DEGREE;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [cos * x + sin * y, cos * y - sin * x, z];
}

/** 從鏡頭的位置正對地球時的三個方向（赤道座標） */
function getEarthAxes([x, y, z]: Vector): [Vector, Vector, Vector] {
  const { right, up, toward } = getAxes({
    latitude: Math.atan2(z, Math.hypot(x, y)) / DEGREE,
    longitude: Math.atan2(y, x) / DEGREE,
  });
  return [right, up, toward];
}

const normalize = (vector: Vector): Vector => {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length) as Vector;
};

export interface EarthFrame {
  // 以地球中心為原點、地球半徑為單位
  camera: SpaceCamera;
  pen: SpacePainter;
  // 太陽的方向（赤道座標）
  sun: Vector;
  // 地球自轉的角度（度），也就是格林威治恆星時；鏡頭用隨地球轉動的座標時是 0
  spin: number;
  // 畫布的寬、高（CSS 像素）與每個 CSS 像素畫幾個點
  width: number;
  height: number;
  ratio: number;
  // 地面多亮；看起來很小時調亮，才像掛在夜空裡
  gain?: number;
}

/**
 * 從太空的任何位置看到的立體地球。先等 programs 編譯完再呼叫 setUp。
 * daylight 是一段 GLSL，以 getDaylight(normal) 傳回那裡沒被遮住的陽光（0–1），用到的變數由呼叫端設定
 */
export function createEarthPainter(
  gl: WebGL2RenderingContext,
  day: ImageBitmap,
  night: ImageBitmap,
  daylight = PLAIN_DAYLIGHT,
) {
  const program = createProgram(gl, SCREEN_VERTEX, getEarthFragment(daylight));

  return {
    programs: [program],
    setUp() {
      const at = getUniforms(gl, program, [
        ...(["uUnit", "uRatio", "uFront", "uView", "uFace", "uAxes", "uPosition"] as const),
        ...(["uFocal", "uSun", "uHalfway", "uPixels", "uTexels"] as const),
        ...(["uDay", "uNight", "uNightLevel", "uGain"] as const),
      ]);
      const textures = [day, night].map((image) => createSurfaceTexture(gl, image, gl.REPEAT));
      gl.useProgram(program);
      gl.uniform1i(at.uDay, 0);
      gl.uniform1i(at.uNight, 1);
      gl.uniform1f(at.uNightLevel, Math.log2(night.width / day.width));

      return ({ camera, pen, sun, spin, width, height, ratio, gain = 1 }: EarthFrame) => {
        const focal = height / 2 / Math.tan((camera.field / 2) * DEGREE);
        // 鏡頭正對的方向在畫面上的位置（CSS 像素，由左下角起算）
        const front = [((camera.center[0] + 1) / 2) * width, ((camera.center[1] + 1) / 2) * height];
        const face = getEarthAxes(camera.position);
        const distance = Math.hypot(...camera.position);
        const pixels = (focal / Math.sqrt(distance ** 2 - 1)) * ratio;
        const halfway = normalize(sun.map((value, axis) => value + face[2][axis]) as Vector);
        gl.useProgram(program);
        gl.uniform2f(at.uUnit, 2 / width, 2 / height);
        gl.uniform1f(at.uRatio, ratio);
        gl.uniform1f(at.uGain, gain);
        gl.uniform2fv(at.uFront, front);
        gl.uniformMatrix3fv(at.uView, false, camera.axes);
        gl.uniformMatrix3fv(at.uFace, false, face.flat());
        gl.uniformMatrix3fv(
          at.uAxes,
          false,
          face.flatMap((axis) => toEarthFixed(axis, spin)),
        );
        gl.uniform3fv(at.uPosition, camera.position);
        gl.uniform1f(at.uFocal, focal);
        gl.uniform3fv(at.uSun, toEarthFixed(sun, spin));
        gl.uniform3fv(at.uHalfway, toEarthFixed(halfway, spin));
        gl.uniform1f(at.uPixels, pixels);
        gl.uniform1f(at.uTexels, day.width / (2 * Math.PI * pixels));
        for (const [index, texture] of textures.entries()) {
          gl.activeTexture(gl.TEXTURE0 + index);
          gl.bindTexture(gl.TEXTURE_2D, texture);
        }
        const spot = pen.getSpot([0, 0, 0]);
        if (spot) {
          // 光暈在 1.4 倍半徑處消失；轉頭時地球偏離中心，透視會把它拉長
          const away = Math.hypot(spot[0] - front[0], spot[1] - front[1]);
          const edge = Math.atan(away / focal) + Math.atan((1.5 * pixels) / ratio / focal);
          const reach = edge < 1.4 ? focal * Math.tan(edge) - away : width * 9;
          pen.fill(spot, reach + 8);
        }
        gl.activeTexture(gl.TEXTURE0);
      };
    },
  };
}
