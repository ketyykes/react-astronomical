import milkyWayUrl from "@/assets/sky/milky-way.webp";
import starsUrl from "@/assets/sky/stars.bin?url";
import {
  getBodyPosition,
  getMoonLight,
  getPlanetMagnitude,
  getRotation,
  PLANETS,
  type SkyFrame,
} from "@/lib/astronomy/sky-frame";
import { rotate, toUnitVector, type SkyRotation } from "@/lib/astronomy/sky-geometry";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import { getSkyColors } from "@/lib/live-sky/sky-colors";
import { decodeStars } from "@/lib/live-sky/stars";
import { createProgram } from "@/lib/webgl/program";

export interface LiveSkyView {
  frame: SkyFrame;
  // 要畫的時刻（毫秒）
  time: number;
  // 閃爍與雲飄動用的秒數
  clock: number;
  // 雲量（0 至 1），0 是不畫雲
  cloud: number;
  // 0 至 1，剛出現時由亮到暗逐漸看到更多星
  reveal: number;
  // 快轉時留下星軌，並畫出行星與月亮；平常由星圖標示
  isFastForward: boolean;
}

export interface LiveSkyRenderer {
  draw: (view: LiveSkyView) => void;
  // 每個 CSS 像素最多畫幾個點
  setMaxPixelRatio: (ratio: number) => void;
  destroy: () => void;
}

interface Assets {
  stars: Float32Array;
  milkyWay: ImageBitmap;
}

// 星軌相鄰兩點之間，天空最多轉動的時間；相當於 0.15 度
const TRAIL_STEP = 36_000;
const MAX_TRAIL_STEPS = 60;
// 雲的邊緣柔和，用較低的解析度畫就夠
const CLOUD_SIZE = 384;
// 快轉時行星的色指數（B−V），取自表 3 的參考值：https://doi.org/10.1016/j.icarus.2016.09.023
const PLANET_COLOR_INDEXES: Record<NakedEyePlanet, number> = {
  mercury: 0.97,
  venus: 0.7,
  mars: 1.36,
  jupiter: 0.86,
  saturn: 1.07,
};
// 與星圖的月亮相同，以地平線的半徑為 1
const MOON_RADIUS = 0.026;

const SCREEN_VERTEX = `#version 300 es
out vec2 vPosition;
void main() {
  vPosition = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(vPosition, 0.0, 1.0);
}`;

const SKY_FRAGMENT = `#version 300 es
precision highp float;
uniform mat3 uRotation;
uniform vec3 uSun, uZenith, uHorizon;
uniform float uNight;
uniform sampler2D uMilkyWay;
in vec2 vPosition;
out vec4 color;

const float PI = 3.14159265;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  // 星圖投影的反算：圖上的位置換成地平座標的方向（x 北、y 西、z 天頂）
  vec2 position = vPosition / max(1.0, length(vPosition));
  float squared = dot(position, position);
  float z = (1.0 - squared) / (1.0 + squared);
  vec3 direction = vec3(position.y * (1.0 + z), position.x * (1.0 + z), z);

  vec3 light = mix(uHorizon, uZenith, pow(z, 0.45));
  // 太陽在地平線下的方位較亮
  float toSun = dot(normalize(direction.xy + 1e-5), normalize(uSun.xy));
  float dusk = smoothstep(-0.31, -0.09, uSun.z);
  light += pow(max(0.0, toSun * 0.5 + 0.5), 3.0) * exp(-z * 7.0) * dusk * vec3(0.6, 0.23, 0.1);

  // 銀河的圖是 J2000 赤道座標，赤經 0 度在中央、往左遞增；矩陣的反矩陣就是轉置
  vec3 equatorial = direction * uRotation;
  vec2 uv = vec2(fract(0.5 - atan(equatorial.y, equatorial.x) / (2.0 * PI)),
                 0.5 - asin(clamp(equatorial.z, -1.0, 1.0)) / PI);
  vec3 milkyWay = pow(textureLod(uMilkyWay, uv, 0.0).rgb, vec3(2.2));
  light += milkyWay * mix(0.1, 1.25, uNight * uNight) * smoothstep(0.0, 0.43, z + 0.08);

  // 井緣的影子
  light *= mix(1.0, 0.5, smoothstep(0.93, 1.0, length(vPosition)));
  // 少量雜訊避免漸層出現色帶
  color = vec4(pow(light, vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

const CLOUD_FRAGMENT = `#version 300 es
precision highp float;
uniform float uNight, uClock, uCloud;
in vec2 vPosition;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, scale = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += scale * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    scale *= 0.5;
  }
  return sum;
}

void main() {
  float squared = min(1.0, dot(vPosition, vPosition));
  float z = (1.0 - squared) / (1.0 + squared);
  // 雲在同一個高度的平面上，愈靠近地平線看起來愈小
  vec2 p = vPosition * (1.0 + z) / (z + 0.5) * 1.9 + vec2(0.01, 0.004) * uClock;
  vec2 warped = p + 1.5 * vec2(fbm(p * 0.9), fbm(p * 0.9 + 5.2));
  float density = fbm(warped);
  float gap = mix(0.6, 0.03, uCloud);
  float alpha = smoothstep(gap, gap + 0.2, density);
  // 朝光的一側較亮，看得出一團一團的厚度
  float relief = density - fbm(warped + vec2(0.22, 0.3));
  float shine = clamp(0.26 + relief * 2.8 + (density - 0.45) * 1.3, 0.0, 1.0);
  vec3 cloud = mix(vec3(0.045, 0.06, 0.1), vec3(0.34, 0.38, 0.47), shine) * mix(1.35, 1.0, uNight);
  // 最厚的地方仍透出一點亮星，才對得上圖上的名稱
  color = vec4(cloud, 1.0) * alpha * 0.86;
}`;

const STAR_VERTEX = `#version 300 es
// 赤經、赤緯（弧度）、視星等、色指數
layout(location = 0) in vec4 aStar;
uniform mat3 uRotation;
uniform float uClock, uScale, uLimit;
uniform bool uIsTrail;
out vec3 vColor;
out float vAlpha, vGlow, vReach;

// 色指數換成色溫（Ballesteros 2012），再近似成顏色
vec3 getColor(float colorIndex) {
  float t = 46.0 * (1.0 / (0.92 * colorIndex + 1.7) + 1.0 / (0.92 * colorIndex + 0.62));
  vec3 color = t <= 66.0
    ? vec3(1.0, 0.39008 * log(t) - 0.63184, 0.5432 * log(t - 10.0) - 1.19625)
    : vec3(1.292936 * pow(t - 60.0, -0.1332), 1.12989 * pow(t - 60.0, -0.0755), 1.0);
  return pow(clamp(color, 0.0, 1.0), vec3(1.5));
}

void main() {
  vec3 direction = uRotation * vec3(cos(aStar.y) * cos(aStar.x), cos(aStar.y) * sin(aStar.x), sin(aStar.y));
  float visible = 1.0 - smoothstep(uLimit - 0.5, uLimit + 0.5, aStar.z);
  if (direction.z < 0.0 || visible == 0.0) {
    gl_Position = vec4(9.0);
    gl_PointSize = 0.0;
    return;
  }
  gl_Position = vec4(direction.yx / (1.0 + direction.z), 0.0, 1.0);
  // 愈靠近地平線，大氣愈厚，星愈暗
  float airMass = 1.0 / (direction.z + 0.025 * exp(-11.0 * direction.z));
  float magnitude = aStar.z + 0.28 * (airMass - 1.0);
  float phase = fract(aStar.x * 917.0);
  // 亮星閃爍，低處較明顯
  float twinkle = uIsTrail || magnitude > 4.5
    ? 1.0
    : 1.0 + 0.35 * (1.0 - direction.z) * sin(uClock * (3.0 + phase * 5.0) + phase * 40.0);
  float flux = pow(10.0, -0.4 * (magnitude - 1.0)) * twinkle;
  vGlow = uIsTrail ? 0.0 : clamp(pow(flux, 0.5) * 0.55, 0.0, 1.0);
  vReach = vGlow > 0.12 ? 5.0 : 2.2;
  gl_PointSize = uScale * (uIsTrail ? 1.3 : 1.2 + 3.5 * pow(flux, 0.36)) * vReach;
  vAlpha = clamp(pow(flux, 0.36) * 1.15, 0.0, 1.5) * visible * (uIsTrail ? 0.5 : 1.0);
  vColor = getColor(aStar.w);
}`;

const STAR_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vColor;
in float vAlpha, vGlow, vReach;
out vec4 color;
void main() {
  float radius = length(gl_PointCoord * 2.0 - 1.0);
  if (radius > 1.0) discard;
  float distance = radius * vReach;
  float core = exp(-distance * distance * 1.6);
  float halo = vGlow * 0.35 / (1.0 + distance * distance * 1.4) * (1.0 - radius) * (1.0 - radius);
  color = vec4((mix(vColor, vec3(1.0), core * 0.55) * core + vColor * halo) * vAlpha, 1.0);
}`;

/** 把另外畫好的一層（星軌或雲）疊上來 */
const LAYER_FRAGMENT = `#version 300 es
precision mediump float;
uniform sampler2D uLayer;
uniform float uStrength;
in vec2 vPosition;
out vec4 color;
void main() {
  color = texture(uLayer, vPosition * 0.5 + 0.5) * uStrength;
}`;

const MOON_VERTEX = `#version 300 es
uniform vec2 uMoon;
uniform float uSize;
void main() {
  gl_Position = vec4(uMoon, 0.0, 1.0);
  gl_PointSize = uSize;
}`;

// 與星圖的月亮相同：盈月亮在西側（圖的右邊），虧月相反
const MOON_FRAGMENT = `#version 300 es
precision highp float;
uniform float uPhase, uSize;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float radius = length(p);
  float edge = 1.0 - smoothstep(1.0 - 3.0 / uSize, 1.0, radius);
  float depth = sqrt(max(0.0, 1.0 - dot(p, p)));
  float lit = smoothstep(-0.05, 0.05, p.x * sin(uPhase) - depth * cos(uPhase));
  // 沒被照亮的部分透出一點天色
  color = vec4(vec3(1.0, 0.96, 0.84) * lit, mix(0.35, 1.0, lit)) * edge;
}`;

let pendingAssets: Promise<Assets> | null = null;

/** 下載恆星與銀河；失敗時下次再試 */
export function loadSkyAssets(): Promise<Assets> {
  pendingAssets ??= Promise.all([loadStars(), loadMilkyWay()]).then(
    ([stars, milkyWay]) => ({ stars, milkyWay }),
    (error: unknown) => {
      pendingAssets = null;
      throw error;
    },
  );
  return pendingAssets;
}

async function loadStars() {
  const response = await fetch(starsUrl);
  if (!response.ok) throw new Error(`恆星資料回傳 ${response.status}`);
  return decodeStars(await response.arrayBuffer());
}

async function loadMilkyWay() {
  const response = await fetch(milkyWayUrl);
  if (!response.ok) throw new Error(`銀河的圖回傳 ${response.status}`);
  // 解碼不佔用主執行緒
  return createImageBitmap(await response.blob());
}

/** 等著色器在背景編譯完；瀏覽器不支援時直接繼續，由之後的查詢等它 */
async function waitForPrograms(gl: WebGL2RenderingContext, programs: WebGLProgram[]) {
  const extension = gl.getExtension("KHR_parallel_shader_compile");
  if (!extension) return;
  const isDone = () =>
    programs.every((program) => gl.getProgramParameter(program, extension.COMPLETION_STATUS_KHR));
  while (!isDone()) await new Promise((resolve) => setTimeout(resolve, 16));
}

/** 在正方形的 canvas 畫出井口的星空，內切圓是地平線；無法繪製或裝置太慢時為 null */
export async function createSkyRenderer(
  canvas: HTMLCanvasElement,
  { stars, milkyWay }: Assets,
  // 訪客自己選擇開啟時，沒有顯示卡加速也照樣畫
  isForced: boolean,
): Promise<LiveSkyRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const skyProgram = createProgram(gl, SCREEN_VERTEX, SKY_FRAGMENT);
  const starProgram = createProgram(gl, STAR_VERTEX, STAR_FRAGMENT);
  const cloudProgram = createProgram(gl, SCREEN_VERTEX, CLOUD_FRAGMENT);
  const layerProgram = createProgram(gl, SCREEN_VERTEX, LAYER_FRAGMENT);
  const moonProgram = createProgram(gl, MOON_VERTEX, MOON_FRAGMENT);
  const programs = [skyProgram, cloudProgram, starProgram, layerProgram, moonProgram];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const getUniforms = <Name extends string>(program: WebGLProgram, names: Name[]) =>
    Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
      Name,
      WebGLUniformLocation | null
    >;
  const sky = getUniforms(skyProgram, ["uRotation", "uSun", "uZenith", "uHorizon", "uNight"]);
  const clouds = getUniforms(cloudProgram, ["uNight", "uClock", "uCloud"]);
  const star = getUniforms(starProgram, ["uRotation", "uClock", "uScale", "uLimit", "uIsTrail"]);
  const layer = getUniforms(layerProgram, ["uStrength"]);
  const moon = getUniforms(moonProgram, ["uMoon", "uSize", "uPhase"]);

  const createPoints = (data: Float32Array | number, usage: number) => {
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (typeof data === "number") gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    else gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    return { array, buffer };
  };
  const starPoints = createPoints(stars, gl.STATIC_DRAW);
  const starCount = stars.length / 4;
  let brightCount = 0;
  while (brightCount < starCount && stars[brightCount * 4 + 2] < 4.5) brightCount += 1;
  const planetPoints = createPoints(PLANETS.length * 16, gl.DYNAMIC_DRAW);

  const createTexture = (wrap: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  };
  const milkyWayTexture = createTexture(gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, milkyWay);
  const trailTexture = createTexture(gl.CLAMP_TO_EDGE);
  const trailBuffer = gl.createFramebuffer();
  const cloudTexture = createTexture(gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA8,
    CLOUD_SIZE,
    CLOUD_SIZE,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    null,
  );
  const cloudBuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, cloudBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cloudTexture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  let maxPixelRatio = 2;
  let size = 0;
  // 星軌畫到哪個時刻；null 表示沒有星軌
  let trailTime: number | null = null;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
    const next = Math.max(1, Math.round(canvas.clientWidth * ratio));
    if (next === size) return;
    size = next;
    canvas.width = size;
    canvas.height = size;
    gl!.viewport(0, 0, size, size);
    // 大小改變時，已經留下的星軌無法沿用
    trailTime = null;
  }

  function startTrail(time: number) {
    gl!.bindTexture(gl!.TEXTURE_2D, trailTexture);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, size, size, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, trailBuffer);
    gl!.framebufferTexture2D(
      gl!.FRAMEBUFFER,
      gl!.COLOR_ATTACHMENT0,
      gl!.TEXTURE_2D,
      trailTexture,
      0,
    );
    gl!.clearColor(0, 0, 0, 1);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    trailTime = time;
  }

  /** 從上次畫到的時刻接著畫，重疊處取較亮的，不會愈疊愈亮 */
  function extendTrail(frame: SkyFrame, time: number, scale: number, limit: number, night: number) {
    if (trailTime === null || time < trailTime) startTrail(frame.start);
    const from = trailTime!;
    // 重新開始畫時，一格畫不完的留到後面幾格，線才不會變成虛線
    const to = Math.min(time, from + MAX_TRAIL_STEPS * TRAIL_STEP);
    const steps = Math.ceil((to - from) / TRAIL_STEP);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, trailBuffer);
    gl!.useProgram(starProgram);
    gl!.bindVertexArray(starPoints.array);
    gl!.blendEquation(gl!.MAX);
    gl!.uniform1i(star.uIsTrail, 1);
    gl!.uniform1f(star.uScale, scale);
    gl!.uniform1f(star.uLimit, Math.min(4.5, limit));
    for (let step = 1; step <= steps; step += 1) {
      const rotation = getRotation(frame, from + ((to - from) * step) / steps);
      gl!.uniformMatrix3fv(star.uRotation, true, rotation);
      gl!.drawArrays(gl!.POINTS, 0, brightCount);
    }
    gl!.blendEquation(gl!.FUNC_ADD);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    trailTime = to;

    // 天亮時星軌跟著變淡
    gl!.useProgram(layerProgram);
    gl!.uniform1f(layer.uStrength, 0.45 + 0.55 * night);
    gl!.bindTexture(gl!.TEXTURE_2D, trailTexture);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  /** 雲蓋在星星前面 */
  function drawClouds(cloud: number, clock: number, night: number) {
    gl!.disable(gl!.BLEND);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, cloudBuffer);
    gl!.viewport(0, 0, CLOUD_SIZE, CLOUD_SIZE);
    gl!.useProgram(cloudProgram);
    gl!.uniform1f(clouds.uNight, night);
    gl!.uniform1f(clouds.uClock, clock);
    gl!.uniform1f(clouds.uCloud, cloud);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, size, size);

    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    gl!.useProgram(layerProgram);
    gl!.uniform1f(layer.uStrength, 1);
    gl!.bindTexture(gl!.TEXTURE_2D, cloudTexture);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  function drawStars(rotation: SkyRotation, clock: number, scale: number, limit: number) {
    gl!.useProgram(starProgram);
    gl!.uniform1i(star.uIsTrail, 0);
    gl!.uniform1f(star.uScale, scale);
    gl!.uniform1f(star.uLimit, limit);
    gl!.uniform1f(star.uClock, clock);
    gl!.uniformMatrix3fv(star.uRotation, true, rotation);
    gl!.bindVertexArray(starPoints.array);
    gl!.drawArrays(gl!.POINTS, 0, starCount);
  }

  function drawPlanets(frame: SkyFrame, time: number, rotation: SkyRotation) {
    // 換回赤道座標，就能與恆星使用同一個程式；反矩陣是轉置
    const inverse = [0, 1, 2].flatMap((column) => [0, 3, 6].map((row) => rotation[row + column]));
    const points = PLANETS.flatMap((id) => {
      const { altitude, azimuth } = getBodyPosition(frame, id, time);
      const { x, y, z } = rotate(inverse, toUnitVector(-azimuth, altitude));
      const magnitude = getPlanetMagnitude(frame, id, time);
      return [Math.atan2(y, x), Math.asin(z), magnitude, PLANET_COLOR_INDEXES[id]];
    });
    gl!.bindBuffer(gl!.ARRAY_BUFFER, planetPoints.buffer);
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, new Float32Array(points));
    gl!.bindVertexArray(planetPoints.array);
    gl!.drawArrays(gl!.POINTS, 0, PLANETS.length);
  }

  function drawMoon(frame: SkyFrame, time: number) {
    const { altitude, azimuth } = getBodyPosition(frame, "moon", time);
    if (altitude < 0) return;
    const { x, y, z } = toUnitVector(-azimuth, altitude);
    gl!.useProgram(moonProgram);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    gl!.uniform2f(moon.uMoon, y / (1 + z), x / (1 + z));
    gl!.uniform1f(moon.uSize, MOON_RADIUS * size);
    gl!.uniform1f(moon.uPhase, (getMoonLight(frame, time).phaseAngle * Math.PI) / 180);
    gl!.drawArrays(gl!.POINTS, 0, 1);
  }

  return {
    draw({ frame, time, clock, cloud, reveal, isFastForward }) {
      resize();
      const rotation = getRotation(frame, time);
      const sunPosition = getBodyPosition(frame, "sun", time);
      const sun = toUnitVector(-sunPosition.azimuth, sunPosition.altitude);
      const { zenith, horizon, night } = getSkyColors(sunPosition.altitude);
      const pixelRatio = size / canvas.clientWidth;
      const scale = pixelRatio * Math.max(1, Math.min(1.5, canvas.clientWidth / 440));
      // 天色愈亮，看得到的星愈少：太陽低於 16 度時到 6.5 等，7 度時剩 2 等
      const skyLimit = Math.min(6.5, 6.5 - 0.5 * (sunPosition.altitude + 16));
      const limit = -2 + (skyLimit + 2) * reveal;

      gl.disable(gl.BLEND);
      gl.useProgram(skyProgram);
      gl.bindTexture(gl.TEXTURE_2D, milkyWayTexture);
      gl.uniformMatrix3fv(sky.uRotation, true, rotation);
      gl.uniform3f(sky.uSun, sun.x, sun.y, sun.z);
      gl.uniform3fv(sky.uZenith, zenith);
      gl.uniform3fv(sky.uHorizon, horizon);
      gl.uniform1f(sky.uNight, night);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (isFastForward) extendTrail(frame, time, scale, skyLimit, night);
      else trailTime = null;
      drawStars(rotation, clock, scale, limit);
      if (isFastForward) {
        drawPlanets(frame, time, rotation);
        drawMoon(frame, time);
      } else if (cloud > 0) {
        drawClouds(cloud * reveal, clock, night);
      }
    },
    setMaxPixelRatio(ratio) {
      maxPixelRatio = ratio;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
