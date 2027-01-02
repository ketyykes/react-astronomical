import { createProgram, getUniforms } from "@/lib/webgl/program";

import type { Vector } from "./surface-scene";

const NOISE_SIZE = 64;
// 雲的邊緣本來就柔和，用較少的點畫再放大，手機也跑得動
const SCALE = 0.5;

const SCREEN_VERTEX = `#version 300 es
out vec2 vSpot;
void main() {
  vSpot = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  gl_Position = vec4(vSpot * 2.0 - 1.0, 0.0, 1.0);
}`;

/** 可以無縫重複的立體雜訊：一格格中的圓球，離球心愈近愈大 */
const NOISE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
uniform float uSlice;
out vec4 color;

vec3 hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

float getBalls(vec3 p, float cells) {
  vec3 cell = floor(p * cells), at = fract(p * cells);
  float nearest = 1.0;
  for (int i = 0; i < 27; i++) {
    vec3 offset = vec3(i % 3, (i / 3) % 3, i / 9) - 1.0;
    vec3 gap = offset + hash(mod(cell + offset, cells) + cells) - at;
    nearest = min(nearest, dot(gap, gap));
  }
  return 1.0 - sqrt(nearest);
}

void main() {
  vec3 p = vec3(vSpot, uSlice);
  color = vec4(getBalls(p, 4.0), getBalls(p, 8.0), getBalls(p, 16.0), getBalls(p + 0.37, 3.0));
}`;

/** 視線一步步穿過雲，累加看到的光；單位是公里，眼睛在原點上方 */
const SEA_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vSpot;
uniform sampler3D uNoise;
uniform mat3 uAxes;
// 畫面的大小（CSS 像素）
uniform vec2 uSize;
uniform vec3 uSun, uColor, uTint;
uniform float uFocal, uExposure, uLevel;
out vec4 color;

const float EYE = 0.62;
const float TOP = 0.34;
const float BOTTOM = -1.1;
const float FARTHEST = 42.0;

/** 在雲裡多深（公里）；負的是離雲多遠。detail 是要看多細 */
float getDepth(vec3 p, float detail) {
  float swell = textureLod(uNoise, vec3(p.xy / 17.0, 0.31), 0.0).a;
  float bank = textureLod(uNoise, vec3(p.yx / 6.7, 0.73), 0.0).a;
  float top = -1.05 + 0.75 * swell + 0.62 * bank;
  vec3 at = p / vec3(3.9, 3.9, 3.3) + swell * 0.31;
  float level = log2(max(1.0, detail * 64.0 / 3.9));
  vec3 balls = textureLod(uNoise, at, level).rgb;
  float small = textureLod(uNoise, at * 3.7 + 0.19, level + 1.9).g;
  return top + 0.62 * (balls.r - 0.55) + 0.30 * (balls.g - 0.5) + 0.13 * (balls.b - 0.5) + 0.10 * (small - 0.5) - p.z;
}

void main() {
  vec3 ray = normalize(uAxes * vec3((vSpot - 0.5) * uSize, -uFocal));
  color = vec4(0.0);
  float start = ray.z < 0.0 ? (EYE - TOP) / -ray.z : FARTHEST;
  if (start >= FARTHEST) return;
  float end = min(FARTHEST, (EYE - BOTTOM) / -ray.z);

  float along = dot(ray, uSun);
  // 朝恆星看時，光穿過雲的邊緣往前散射，邊緣會發亮
  float ahead = 0.55 + 0.9 * pow(max(0.0, along), 6.0) + 1.2 * pow(max(0.0, along), 40.0);
  float seed = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float t = start;
  float clear = 1.0, where = 0.0;
  vec3 light = vec3(0.0);
  for (int i = 0; i < 90 && t < end && clear > 0.02; i++) {
    vec3 p = vec3(0.0, 0.0, EYE) + ray * t;
    float detail = t / uFocal * 2.0;
    float depth = getDepth(p, detail);
    float stride = 0.030 + t * 0.006;
    if (depth > 0.0) {
      float thick = min(depth * 14.0, 1.0) * 15.0;
      float step_ = 1.0 - exp(-thick * stride);
      // 往恆星的方向還要穿過多少雲
      float cover = max(0.0, getDepth(p + uSun * 0.07, detail)) * 0.9 + max(0.0, getDepth(p + uSun * 0.24, detail)) * 1.1 + max(0.0, getDepth(p + uSun * 0.60, detail + 0.1)) * 0.9;
      float direct = 0.80 * exp(-cover * 9.0) + 0.20 * exp(-cover * 2.2);
      float open_ = smoothstep(-1.0, 0.25, p.z);
      vec3 shade = uTint * uTint * vec3(0.85, 0.95, 1.15);
      light += clear * step_ * (uTint * direct * ahead * 1.75 + shade * (0.015 + 0.10 * open_));
      where += clear * step_ * t;
      clear *= 1.0 - step_;
      t += stride * (0.7 + 0.6 * seed);
    } else {
      t += max(stride * (0.7 + 0.6 * seed), -depth * 0.55);
    }
  }
  // 走到底都沒遇到雲的地方，底下是更深、更暗的雲
  light += clear * uTint * uTint * 0.05;
  where += clear * t;
  // 遠處融進薄霧，地平線才不會像剪出來的
  float haze = 1.0 - exp(-where / 15.0);
  light = mix(light, uTint * uTint * (0.20 + 0.5 * pow(max(0.0, along), 5.0)), haze);
  float cover = 1.0 - smoothstep(FARTHEST * 0.5, FARTHEST, start);
  vec3 seen = pow(1.0 - exp(-light * uColor * uExposure * 1.5), vec3(1.0 / 2.2));
  color = vec4(seen * uLevel * cover, cover);
}`;

const COPY_FRAGMENT = `#version 300 es
precision mediump float;
in vec2 vSpot;
uniform sampler2D uImage;
out vec4 color;
void main() { color = texture(uImage, vSpot); }`;

export interface CloudView {
  axes: number[];
  focal: number;
  sun: Vector;
  color: Vector;
  // 雲的顏色
  tint: Vector;
  exposure: number;
  level: number;
}

/** 從雲頂上方看到的雲海。programs 編譯完才能呼叫 setUp */
export function createCloudSea(gl: WebGL2RenderingContext) {
  const noise = createProgram(gl, SCREEN_VERTEX, NOISE_FRAGMENT);
  const sea = createProgram(gl, SCREEN_VERTEX, SEA_FRAGMENT);
  const copy = createProgram(gl, SCREEN_VERTEX, COPY_FRAGMENT);

  function setUp() {
    const uniforms = getUniforms(gl, sea, [
      ...(["uNoise", "uAxes", "uSize", "uSun", "uColor", "uTint"] as const),
      ...(["uFocal", "uExposure", "uLevel"] as const),
    ]);
    const emptyArray = gl.createVertexArray();
    const buffer = gl.createFramebuffer();
    const image = gl.createTexture();
    const balls = gl.createTexture();
    let size = "";

    gl.bindVertexArray(emptyArray);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, balls);
    const levels = Math.log2(NOISE_SIZE) + 1;
    gl.texStorage3D(gl.TEXTURE_3D, levels, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, NOISE_SIZE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.viewport(0, 0, NOISE_SIZE, NOISE_SIZE);
    gl.useProgram(noise);
    const uSlice = gl.getUniformLocation(noise, "uSlice");
    for (let slice = 0; slice < NOISE_SIZE; slice++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, balls, 0, slice);
      gl.uniform1f(uSlice, (slice + 0.5) / NOISE_SIZE);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.generateMipmap(gl.TEXTURE_3D);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    return (view: CloudView) => {
      const { clientWidth, clientHeight, width, height } = gl.canvas as HTMLCanvasElement;
      const [w, h] = [width, height].map((value) => Math.ceil(value * SCALE));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, image);
      if (size !== `${w},${h}`) {
        size = `${w},${h}`;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
          gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
        }
      }

      gl.bindVertexArray(emptyArray);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      const { FRAMEBUFFER, COLOR_ATTACHMENT0, TEXTURE_2D } = gl;
      gl.framebufferTexture2D(FRAMEBUFFER, COLOR_ATTACHMENT0, TEXTURE_2D, image, 0);
      gl.viewport(0, 0, w, h);
      gl.useProgram(sea);
      gl.uniform1i(uniforms.uNoise, 2);
      gl.uniformMatrix3fv(uniforms.uAxes, false, view.axes);
      gl.uniform2f(uniforms.uSize, clientWidth, clientHeight);
      gl.uniform1f(uniforms.uFocal, view.focal);
      gl.uniform3fv(uniforms.uSun, view.sun);
      gl.uniform3fv(uniforms.uColor, view.color);
      gl.uniform3fv(uniforms.uTint, view.tint);
      gl.uniform1f(uniforms.uExposure, view.exposure);
      gl.uniform1f(uniforms.uLevel, view.level);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(copy);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    };
  }

  return { programs: [noise, sea, copy], setUp };
}
