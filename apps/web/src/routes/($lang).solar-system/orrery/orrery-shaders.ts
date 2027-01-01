import { CAMERA } from "@/lib/webgl/planet-shaders";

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
