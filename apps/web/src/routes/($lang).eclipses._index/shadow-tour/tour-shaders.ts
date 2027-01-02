import { ECLIPSE_SUNLIGHT } from "@/lib/eclipse-map/sunlight-shader";

/** 月影；uShadowLevel 是影子有多深，換下一次日全食時先淡出再淡入 */
export const SHADOW_DAYLIGHT = `${ECLIPSE_SUNLIGHT}
uniform float uShadowLevel;
float getDaylight(vec3 normal) { return mix(1.0, getSunlight(normal), uShadowLevel); }`;

/** 貼著地面的全食帶；座標隨地球轉動 */
export const BAND_VERTEX = `#version 300 es
// 地面的位置、離食甚的小時數
layout(location = 0) in vec4 aPoint;
// 鏡頭的右、上、朝向鏡頭的方向，以及位置
uniform mat3 uAxes;
uniform vec3 uPosition;
uniform vec2 uUnit;
uniform float uFocal;
out float vHours, vSide, vFacing;
out vec3 vPoint;
void main() {
  vec3 away = aPoint.xyz - uPosition;
  vec3 view = away * uAxes;
  gl_Position = vec4(view.xy * uFocal * uUnit, 0.0, -view.z);
  vHours = aPoint.w;
  vSide = float(gl_VertexID & 1) * 2.0 - 1.0;
  // 在地球背面或邊緣時是 0 以下
  vFacing = dot(aPoint.xyz, -normalize(away));
  vPoint = aPoint.xyz;
}`;

export const BAND_FRAGMENT = `#version 300 es
precision highp float;
in float vHours, vSide, vFacing;
in vec3 vPoint;
// 現在的時刻、整條帶的深淺
uniform float uNow, uLevel;
// 本影在地面的位置與大約的半徑
uniform vec4 uSpot;
out vec4 color;
const vec3 GOLD = vec3(1.0, 0.70, 0.30);
void main() {
  float front = smoothstep(0.0, 0.12, vFacing);
  // 影子還沒到的地方很淡，剛經過的地方最亮
  float passed = smoothstep(0.015, -0.015, vHours - uNow);
  float glow = mix(0.22, 0.62 + 0.30 * exp(-(uNow - vHours) * 5.0), passed);
  float edge = abs(vSide);
  float shape = (0.55 + 0.45 * smoothstep(0.5, 0.95, edge)) * smoothstep(1.0, 1.0 - 1.5 * fwidth(vSide), edge);
  // 本影所在的地方要看得到是黑的
  float outside = smoothstep(uSpot.w * 0.85, uSpot.w * 1.5, distance(vPoint, uSpot.xyz));
  float alpha = front * glow * shape * mix(1.0, outside, 0.9) * uLevel;
  color = vec4(GOLD * alpha, alpha * 0.8);
}`;
