import { STAR_COLOR } from "@/lib/live-sky/sky-assets";

// 鏡頭：uCenter 是太陽系的中心在畫面上的位置、uUnit 是一個單位的大小（都以裁切空間表示）
const CAMERA = `
uniform mat3 uAxes;
uniform vec2 uCenter, uUnit;
uniform float uFocal;`;

export const BACKDROP_VERTEX = `#version 300 es
${CAMERA}
out vec3 vDirection;
void main() {
  vec2 position = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(position, 0.0, 1.0);
  // 矩陣的三欄依序是右、上與朝向鏡頭的方向
  vDirection = uAxes * vec3((position - uCenter) / uUnit, -uFocal);
}`;

// 黃道座標換到赤道座標，黃赤交角 23.44 度
const TO_EQUATORIAL = `
const mat3 TO_EQUATORIAL = mat3(1.0, 0.0, 0.0, 0.0, 0.9174821, 0.3977772, 0.0, -0.3977772, 0.9174821);`;

export const BACKDROP_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uMilkyWay;
in vec3 vDirection;
out vec4 color;
const float PI = 3.14159265;
${TO_EQUATORIAL}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 direction = TO_EQUATORIAL * normalize(vDirection);
  vec2 uv = vec2(fract(0.5 - atan(direction.y, direction.x) / (2.0 * PI)),
                 0.5 - asin(clamp(direction.z, -1.0, 1.0)) / PI);
  vec3 light = vec3(0.0009, 0.0016, 0.005) + pow(textureLod(uMilkyWay, uv, 0.0).rgb, vec3(2.6)) * vec3(0.34, 0.37, 0.46);
  color = vec4(pow(light, vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

export const STAR_VERTEX = `#version 300 es
// 赤經、赤緯（弧度）、視星等、色指數
layout(location = 0) in vec4 aStar;
${CAMERA}
uniform float uScale;
out vec3 vColor;
out float vAlpha;
${TO_EQUATORIAL}

${STAR_COLOR}

void main() {
  vec3 equatorial = vec3(cos(aStar.y) * cos(aStar.x), cos(aStar.y) * sin(aStar.x), sin(aStar.y));
  // 都是正交矩陣，反過來乘就是反矩陣
  vec3 view = (equatorial * TO_EQUATORIAL) * uAxes;
  gl_PointSize = 0.0;
  gl_Position = vec4(9.0);
  if (view.z > -0.05) return;
  gl_Position = vec4(uCenter + view.xy / -view.z * uFocal * uUnit, 0.0, 1.0);
  float flux = pow(10.0, -0.4 * (aStar.z - 1.0));
  gl_PointSize = uScale * (2.4 + 3.6 * pow(flux, 0.36));
  // 最亮的星也不能像一顆沒有名稱的行星
  vAlpha = clamp(pow(flux, 0.33) * 1.5, 0.0, 0.85);
  vColor = getColor(aStar.w);
}`;

export const STAR_FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vColor;
in float vAlpha;
out vec4 color;
void main() {
  float radius = length(gl_PointCoord * 2.0 - 1.0);
  float core = exp(-radius * radius * 5.0) - 0.0067;
  color = vec4(max(0.0, core) * vAlpha * mix(vColor, vec3(1.0), core * 0.4), 0.0);
}`;

/** 軌道是有寬度的線：每一段四個角，在畫面上往兩側撐開 */
export const ORBIT_VERTEX = `#version 300 es
// 這一段的起點與終點（天文單位，黃道座標），w 是從春分點起算的黃經（弧度）
layout(location = 0) in vec4 aStart;
layout(location = 1) in vec4 aEnd;
${CAMERA}
uniform vec3 uTarget;
uniform float uDistance, uTrueness, uOuterRadius, uOuterDistance, uWidth;
uniform vec2 uViewport;
out float vSide, vLongitude, vFade;

// 與俯瞰圖相同的距離換算，黃緯用同一個比例
vec3 place(vec3 point) {
  float distance = length(point.xy);
  float radius = uOuterRadius * pow(distance / uOuterDistance, 0.5 + uTrueness / 2.0);
  return point * radius / distance;
}

void main() {
  vec3 from = (place(aStart.xyz) - uTarget) * uAxes;
  vec3 to = (place(aEnd.xyz) - uTarget) * uAxes;
  // 裁到鏡頭前方
  float near = uDistance * 0.98;
  gl_Position = vec4(9.0);
  if (from.z > near && to.z > near) return;
  if (from.z > near) from = mix(to, from, (near - to.z) / (from.z - to.z));
  if (to.z > near) to = mix(from, to, (near - from.z) / (to.z - from.z));

  vec2 a = uCenter + from.xy * uFocal / (uDistance - from.z) * uUnit;
  vec2 b = uCenter + to.xy * uFocal / (uDistance - to.z) * uUnit;
  vec2 along = normalize((b - a) * uViewport + 1e-6);
  vec2 across = vec2(-along.y, along.x);
  bool isEnd = gl_VertexID > 1;
  vSide = gl_VertexID % 2 == 0 ? -1.0 : 1.0;
  gl_Position = vec4((isEnd ? b : a) + across * vSide * uWidth / uViewport, 0.0, 1.0);
  vLongitude = isEnd ? aEnd.w : aStart.w;
  // 離鏡頭太近的線不畫，靠近行星時才不會橫過畫面
  vFade = smoothstep(0.02, 0.25, (uDistance - (isEnd ? to.z : from.z)) / uDistance);
}`;

export const ORBIT_FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 uColor;
uniform float uStrength, uPlanet;
in float vSide, vLongitude, vFade;
out vec4 color;
void main() {
  // 行星剛走過的地方最亮，越久以前越暗
  float behind = fract((uPlanet - vLongitude) / 6.28318531);
  float trail = 0.16 + 0.84 * pow(1.0 - behind, 2.6);
  color = vec4(uColor * trail * uStrength * vFade * smoothstep(1.0, 0.35, abs(vSide)), 0.0);
}`;

/** 太陽與行星：以中心為準的方形，vPosition 以天體的半徑為 1 */
export const BODY_VERTEX = `#version 300 es
${CAMERA}
uniform vec2 uPosition;
uniform float uRadius, uExtent;
out vec2 vPosition;
void main() {
  vPosition = vec2(gl_VertexID % 2 == 0 ? -1.0 : 1.0, gl_VertexID < 2 ? -1.0 : 1.0) * uExtent;
  gl_Position = vec4(uCenter + (uPosition + vPosition * uRadius) * uUnit, 0.0, 1.0);
}`;

export const PLANET_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uSurface, uRing;
// 天體的三個軸（經度 0 度、東經 90 度、北極）與太陽的方向，都以畫面的右、上、朝向鏡頭表示
uniform mat3 uBody;
uniform vec3 uSun, uHaze;
uniform float uPixels, uAmbient;
uniform bool uHasRing;
in vec2 vPosition;
out vec4 color;
const float PI = 3.14159265;
// 環的貼圖由內到外涵蓋的範圍，以土星的赤道半徑為 1；依恩克環縫與卡西尼縫的位置對出
const vec2 RING = vec2(1.154, 2.340);

vec4 getRing(float radius) {
  float position = (radius - RING.x) / (RING.y - RING.x);
  if (position < 0.0 || position > 1.0) return vec4(0.0);
  float level = max(0.0, log2(float(textureSize(uRing, 0).x) / ((RING.y - RING.x) * uPixels)));
  vec4 ring = textureLod(uRing, vec2(position, 0.5), level);
  return vec4(ring.rgb * 1.9, ring.a);
}

void main() {
  float squared = dot(vPosition, vPosition);
  float radius = sqrt(squared);
  float edge = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  vec4 result = vec4(0.0);
  float depth = sqrt(max(0.0, 1.0 - squared));

  if (edge > 0.0) {
    vec3 normal = normalize(vec3(vPosition, depth));
    vec3 ground = normal * uBody;
    vec2 uv = vec2(atan(ground.y, ground.x) / (2.0 * PI) + 0.5,
                   0.5 - atan(ground.z, length(ground.xy)) / PI);
    float texels = float(textureSize(uSurface, 0).y) / (PI * uPixels);
    vec3 surface = pow(textureLod(uSurface, uv, max(0.0, log2(texels / sqrt(max(depth, 0.05))))).rgb, vec3(2.2));
    float facing = dot(normal, uSun);
    float daylight = smoothstep(-0.05, 0.12, facing) * (0.12 + 0.88 * max(0.0, facing));
    if (uHasRing) {
      // 環的影子落在土星上
      float toPlane = -dot(normal, uBody[2]) / dot(uSun, uBody[2]);
      if (toPlane > 0.0) daylight *= 1.0 - 0.75 * getRing(length(normal + uSun * toPlane)).a;
    }
    vec3 light = surface * (uAmbient + (1.25 - uAmbient) * daylight);
    // 大氣在邊緣透出的光
    light += uHaze * pow(1.0 - depth, 3.0) * smoothstep(-0.25, 0.5, facing);
    result = vec4(pow(light, vec3(1.0 / 2.2)) * edge, edge);
  }

  if (uHasRing) {
    vec3 pole = uBody[2];
    float z = abs(pole.z) < 1e-3 ? 1e3 : -dot(vPosition, pole.xy) / pole.z;
    vec3 point = vec3(vPosition, z);
    vec4 ring = getRing(length(point));
    if (ring.a > 0.0 && (z > depth || radius > 1.0 - 0.5 / uPixels)) {
      float along = dot(point, uSun);
      // 影子的邊緣稍微柔化，影子裡留一點散射的光
      float shadow = along < 0.0 ? smoothstep(1.03, 0.94, length(point - uSun * along)) : 0.0;
      // 太陽與鏡頭在環的兩側時，看到的是透過來的光，比較暗
      float side = dot(uSun, pole) * pole.z > 0.0 ? 1.0 : 0.45;
      vec3 light = ring.rgb * mix(side, 0.12, shadow);
      result = vec4(light * ring.a, ring.a) + result * (1.0 - ring.a);
    }
  }
  color = result;
}`;

export const SUN_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uSurface;
uniform mat3 uBody;
uniform float uPixels, uClock, uGlow, uExtent;
in vec2 vPosition;
out vec4 color;
const float PI = 3.14159265;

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

void main() {
  float radius = length(vPosition);
  float edge = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  // 光暈往外快速變暗，帶一點隨時間變化的條紋
  float outside = max(0.0, radius - 0.9);
  vec2 direction = vPosition / max(radius, 1e-3);
  float rays = noise(direction * 3.0 + vec2(uClock * 0.05, radius * 0.4 - uClock * 0.12))
             + 0.5 * noise(direction * 8.0 - uClock * 0.07);
  float falloff = smoothstep(uExtent, uExtent * 0.3, radius);
  float glow = (0.72 * exp(-outside * 1.9) + 0.24 / (1.0 + outside * outside * 0.9)) * (0.55 + 0.55 * rays) * falloff;
  vec3 light = vec3(1.0, 0.62, 0.26) * glow * uGlow;

  if (edge > 0.0) {
    float depth = sqrt(max(0.0, 1.0 - radius * radius));
    vec3 ground = vec3(vPosition, depth) * uBody;
    vec2 uv = vec2(atan(ground.y, ground.x) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(ground.z, -1.0, 1.0)) / PI);
    uv += 0.006 * vec2(noise(uv * 60.0 + uClock * 0.25), noise(uv * 60.0 - uClock * 0.2));
    float texels = float(textureSize(uSurface, 0).y) / (PI * uPixels);
    vec3 surface = pow(textureLod(uSurface, uv, max(0.0, log2(texels))).rgb, vec3(1.5));
    // 中央較亮，邊緣較暗，與真正的太陽相同
    vec3 disc = mix(surface * vec3(1.5, 1.15, 0.75), vec3(1.0, 0.93, 0.74), 0.55 * depth) * (0.62 + 0.5 * depth);
    light = mix(light, disc, edge);
  }
  color = vec4(light, edge);
}`;
