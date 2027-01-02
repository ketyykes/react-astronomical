import { type SkyAssets, STAR_COLOR } from "@/lib/live-sky/sky-assets";
import { createProgram, getUniforms } from "@/lib/webgl/program";

// uAxes 的三欄依序是畫面右方、上方與朝向鏡頭的方向（赤道座標）；
// uCenter 是主角的中心在畫面上的位置、uUnit 是一個單位的大小（都以裁切空間表示）、uFocal 是焦距
const CAMERA = `
uniform mat3 uAxes;
uniform vec2 uCenter, uUnit;
uniform float uFocal;`;

const BACKDROP_VERTEX = `#version 300 es
${CAMERA}
out vec3 vDirection;
void main() {
  vec2 position = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(position, 0.0, 1.0);
  vDirection = uAxes * vec3((position - uCenter) / uUnit, -uFocal);
}`;

const BACKDROP_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uMilkyWay;
in vec3 vDirection;
out vec4 color;
uniform float uGlow, uBase;
const float PI = 3.14159265;

void main() {
  vec3 direction = normalize(vDirection);
  vec2 uv = vec2(fract(0.5 - atan(direction.y, direction.x) / (2.0 * PI)),
                 0.5 - asin(clamp(direction.z, -1.0, 1.0)) / PI);
  vec3 light = vec3(0.0009, 0.0016, 0.005) * uBase + pow(textureLod(uMilkyWay, uv, 0.0).rgb, vec3(2.6)) * vec3(0.34, 0.37, 0.46) * uGlow;
  color = vec4(pow(light, vec3(1.0 / 2.2)), 1.0);
}`;

// 銀河很模糊，先畫在較小的圖上再放大，才不必每個像素都換算方向；銀河是主角的頁面另外指定；小圖每色 10 位元，放大時加的雜訊才有作用
const DEFAULT_SHRINK = 4;

const COPY_VERTEX = `#version 300 es
out vec2 vPosition;
void main() {
  vPosition = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  gl_Position = vec4(vPosition * 2.0 - 1.0, 0.0, 1.0);
}`;

const COPY_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uImage;
in vec2 vPosition;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  // 加上極小的雜訊，暗處的漸層才不會一階一階的
  color = vec4(texture(uImage, vPosition).rgb + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

const STAR_VERTEX = `#version 300 es
// 赤經、赤緯（弧度）、視星等、色指數
layout(location = 0) in vec4 aStar;
${CAMERA}
uniform float uScale, uFaintest;
out vec3 vColor;
out float vAlpha;

${STAR_COLOR}

void main() {
  vec3 equatorial = vec3(cos(aStar.y) * cos(aStar.x), cos(aStar.y) * sin(aStar.x), sin(aStar.y));
  // 正交矩陣反過來乘就是反矩陣
  vec3 view = equatorial * uAxes;
  gl_PointSize = 0.0;
  gl_Position = vec4(9.0);
  if (view.z > -0.05) return;
  gl_Position = vec4(uCenter + view.xy / -view.z * uFocal * uUnit, 0.0, 1.0);
  float flux = pow(10.0, -0.4 * (aStar.z - 1.0));
  gl_PointSize = uScale * (2.4 + 3.6 * pow(flux, 0.36));
  // 最亮的星也不能像一顆沒有名稱的行星
  vAlpha = clamp(pow(flux, 0.33) * 1.5, 0.0, 0.85);
  // 接近極限的星慢慢變淡，改變極限時才不會突然出現
  vAlpha *= 1.0 - smoothstep(uFaintest - 0.8, uFaintest + 0.1, aStar.z);
  vColor = getColor(aStar.w);
}`;

const STAR_FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vColor;
in float vAlpha;
out vec4 color;
void main() {
  float radius = length(gl_PointCoord * 2.0 - 1.0);
  float core = exp(-radius * radius * 5.0) - 0.0067;
  color = vec4(max(0.0, core) * vAlpha * mix(vColor, vec3(1.0), core * 0.4), 0.0);
}`;

export interface DeepSkyView {
  // 畫面右方、上方與朝向鏡頭的方向，赤道座標，依序排成 9 個數字
  axes: number[];
  center: [number, number];
  unit: [number, number];
  focal: number;
  // 每個 CSS 像素畫幾個點
  ratio: number;
  // 銀河的亮度，1 是太陽系頁的亮度
  glow: number;
  // 沒有星星的地方有多亮，不指定時是 1
  base?: number;
  // 最暗看得到幾等星；不指定時全部都畫
  faintest?: number;
}

/** 太空頁面的背景：真實的恆星與銀河。先等 programs 編譯完再呼叫 setUp */
export function createDeepSky(
  gl: WebGL2RenderingContext,
  { stars, milkyWay }: SkyAssets,
  shrink = DEFAULT_SHRINK,
) {
  const backdropProgram = createProgram(gl, BACKDROP_VERTEX, BACKDROP_FRAGMENT);
  const copyProgram = createProgram(gl, COPY_VERTEX, COPY_FRAGMENT);
  const starProgram = createProgram(gl, STAR_VERTEX, STAR_FRAGMENT);

  return {
    programs: [backdropProgram, copyProgram, starProgram],
    /** 建立貼圖與頂點，回傳繪製的函式；畫完後混色是開啟的，顏色都已乘上不透明度 */
    setUp() {
      const cameras = [backdropProgram, starProgram].map((program) => ({
        program,
        ...getUniforms(gl, program, ["uAxes", "uCenter", "uUnit", "uFocal"]),
      }));
      const { uScale, uFaintest } = getUniforms(gl, starProgram, ["uScale", "uFaintest"]);
      const { uGlow, uBase } = getUniforms(gl, backdropProgram, ["uGlow", "uBase"]);
      const texture = createSurfaceTexture(gl, milkyWay, gl.REPEAT);
      const image = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      let size = "";
      const emptyArray = gl.createVertexArray();
      const starArray = gl.createVertexArray();
      gl.bindVertexArray(starArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

      return ({ axes, center, unit, focal, ratio, glow, base = 1, faintest = 99 }: DeepSkyView) => {
        for (const { program, uAxes, uCenter, uUnit, uFocal } of cameras) {
          gl.useProgram(program);
          gl.uniformMatrix3fv(uAxes, false, axes);
          gl.uniform2fv(uCenter, center);
          gl.uniform2fv(uUnit, unit);
          gl.uniform1f(uFocal, focal);
        }
        const { drawingBufferWidth, drawingBufferHeight } = gl;
        const width = Math.ceil(drawingBufferWidth / ratio / shrink);
        const height = Math.ceil(drawingBufferHeight / ratio / shrink);
        gl.activeTexture(gl.TEXTURE0);
        if (size !== `${width}x${height}`) {
          size = `${width}x${height}`;
          gl.bindTexture(gl.TEXTURE_2D, image);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGB10_A2,
            width,
            height,
            0,
            gl.RGBA,
            gl.UNSIGNED_INT_2_10_10_10_REV,
            null,
          );
        }
        gl.disable(gl.BLEND);
        gl.bindVertexArray(emptyArray);
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.viewport(0, 0, width, height);
        gl.useProgram(backdropProgram);
        gl.uniform1f(uGlow, glow);
        gl.uniform1f(uBase, base);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, drawingBufferWidth, drawingBufferHeight);
        gl.useProgram(copyProgram);
        gl.bindTexture(gl.TEXTURE_2D, image);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        // 顏色都已經乘上不透明度；光（不透明度為 0）會直接加上去
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(starProgram);
        gl.uniform1f(uScale, ratio);
        gl.uniform1f(uFaintest, faintest);
        gl.bindVertexArray(starArray);
        gl.drawArrays(gl.POINTS, 0, stars.length / 4);
      };
    },
  };
}

/** 縮小時也清楚的貼圖 */
export function createSurfaceTexture(gl: WebGL2RenderingContext, image: ImageBitmap, wrap: number) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}
