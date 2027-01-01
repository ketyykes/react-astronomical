import { EARTH_SURFACE } from "@/lib/webgl/earth-surface";

// uAxes 的三欄依序是畫面右方、上方與朝向觀察者的方向（隨地球轉動的座標）
export const EARTH_VERTEX = `#version 300 es
uniform vec2 uCenter, uUnit;
out vec2 vPosition;
void main() {
  // 比大氣的光暈大一點的方形，單位是地球半徑
  vPosition = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.8 - 1.4;
  gl_Position = vec4(uCenter + vPosition * uUnit, 0.0, 1.0);
}`;

export const EARTH_FRAGMENT = `#version 300 es
${EARTH_SURFACE}
in vec2 vPosition;
out vec4 color;

void main() {
  float radius = length(vPosition);
  if (radius > 1.4) discard;
  float edge = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  vec3 light = vec3(0.0);
  if (edge > 0.0) light = sqrt(min(getSurface(vPosition / max(1.0, radius), 1.0), 1.0)) * edge;
  if (edge < 1.0) light += getHalo(max(1.0, radius), dot(uAxes * vec3(vPosition / radius, 0.0), uSun)) * (1.0 - edge);
  color = vec4(light, edge);
}`;

/** 軌道線：每一段四個角，在畫面上往兩側撐開 */
export const ORBIT_VERTEX = `#version 300 es
// 位置與分鐘數，再加上是否受陽光照射
layout(location = 0) in vec4 aStart;
layout(location = 1) in float aStartLit;
layout(location = 2) in vec4 aEnd;
layout(location = 3) in float aEndLit;
uniform mat3 uAxes;
uniform vec2 uCenter, uUnit, uViewport;
uniform float uWidth;
out vec3 vPosition;
out float vSide, vMinutes, vLit;

void main() {
  vec3 from = aStart.xyz * uAxes;
  vec3 to = aEnd.xyz * uAxes;
  vec2 a = uCenter + from.xy * uUnit;
  vec2 b = uCenter + to.xy * uUnit;
  vec2 along = normalize((b - a) * uViewport + 1e-6);
  bool isEnd = gl_VertexID > 1;
  vSide = gl_VertexID % 2 == 0 ? -1.0 : 1.0;
  gl_Position = vec4((isEnd ? b : a) + vec2(-along.y, along.x) * vSide * uWidth / uViewport, 0.0, 1.0);
  vPosition = isEnd ? to : from;
  vMinutes = isEnd ? aEnd.w : aStart.w;
  vLit = isEnd ? aEndLit : aStartLit;
}`;

export const ORBIT_FRAGMENT = `#version 300 es
precision highp float;
// 現在的分鐘數與一圈有幾分鐘
uniform float uNow, uOrbit;
in vec3 vPosition;
in float vSide, vMinutes, vLit;
out vec4 color;
void main() {
  // 被地球擋住的部分
  if (vPosition.z < 0.0 && dot(vPosition.xy, vPosition.xy) < 1.0) discard;
  float offset = vMinutes - uNow;
  if (abs(offset) > uOrbit) discard;
  // 未來一圈是實線、過去一圈是虛線，愈遠愈淡
  float dash = offset > 0.0 ? 1.0 : step(fract(vMinutes * 0.75), 0.5);
  // 尾端淡出，繞過背面再出現的一小段才不像另一條軌道
  float distance = abs(offset) / uOrbit;
  float fade = (1.0 - 0.65 * distance) * smoothstep(1.0, 0.75, distance);
  float alpha = dash * fade * mix(0.42, 1.0, vLit) * smoothstep(1.0, 0.4, abs(vSide));
  color = vec4(mix(vec3(0.93, 0.5, 0.24), vec3(1.0, 0.68, 0.36), vLit) * alpha, alpha);
}`;
