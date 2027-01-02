/** 日球層頂：半透明的泡泡，邊緣較亮；實際形狀不是正圓 */
export const BUBBLE_VERTEX = `#version 300 es
uniform vec2 uUnit;
out vec2 vSpot;
void main() {
  vec2 position = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  gl_Position = vec4(position, 0.0, 1.0);
  vSpot = (position + 1.0) / uUnit;
}`;

export const BUBBLE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
uniform vec2 uSpot;
uniform float uRadius, uBright;
out vec4 color;
void main() {
  float away = length(vSpot - uSpot) / uRadius;
  if (away > 1.0) discard;
  float rim = pow(away, 9.0) * (1.0 - smoothstep(1.0 - 1.5 / uRadius, 1.0, away));
  color = vec4(vec3(0.24, 0.46, 0.92) * (0.035 + 0.42 * rim) * uBright, 0.0);
}`;

export const CRAFT_VERTEX = `#version 300 es
layout(location = 0) in vec3 aSpot;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in float aGloss;
// uSpin 把太空船的方向轉成赤道座標
uniform mat3 uView, uSpin;
// 太空船在畫面上的位置、每個 CSS 像素的大小、焦距，以及離鏡頭幾公尺
uniform vec2 uCenter, uUnit;
uniform float uFocal, uDistance;
out vec3 vNormal, vSpot, vColor, vSeen;
out float vGloss;
void main() {
  vec3 turned = uSpin * aSpot;
  vec3 seen = turned * uView;
  float depth = uDistance - seen.z;
  gl_Position = vec4(uCenter * depth + seen.xy * uFocal * uUnit, (depth - uDistance) / 20.0 * depth, depth);
  vNormal = uSpin * aNormal;
  vSpot = aSpot;
  vSeen = uView * vec3(-seen.xy, depth);
  vColor = aColor;
  vGloss = aGloss;
}`;

export const CRAFT_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal, vSpot, vColor, vSeen;
in float vGloss;
// 太陽的方向（赤道座標與太空船自己的座標）
uniform vec3 uSun, uLocalSun;
// 背光面的柔和光線從哪個方向來
uniform vec3 uFill;
uniform float uDishRadius;
out vec4 color;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 toward = normalize(vSeen);
  if (dot(normal, toward) < 0.0) normal = -normal;
  // 天線擋住陽光：往太陽看過去會穿過碟子的，就在影子裡
  float lit = 1.0;
  float rise = (0.75 - vSpot.z) / max(0.05, uLocalSun.z);
  if (vSpot.z < 0.4 && uLocalSun.z > 0.05) {
    float off = length(vSpot.xy + uLocalSun.xy * rise);
    lit = smoothstep(uDishRadius - 0.03, uDishRadius + 0.03, off);
  }
  float sun = max(0.0, dot(normal, uSun)) * lit;
  vec3 halfway = normalize(uSun + toward);
  float shine = pow(max(0.0, dot(normal, halfway)), mix(12.0, 70.0, vGloss)) * vGloss * lit * step(0.0, dot(normal, uSun));
  // 背光面只有星光；真正的星光更暗，調亮並讓各個面深淺不同，才看得出形狀
  float edge = pow(1.0 - max(0.0, dot(normal, toward)), 3.0);
  float side = 0.5 + 0.5 * dot(normal, uFill);
  vec3 fill = vec3(0.10, 0.125, 0.19) * side * side + vec3(0.012, 0.014, 0.02) + vec3(0.10, 0.13, 0.2) * edge;
  float gleam = pow(max(0.0, dot(normal, normalize(uFill + toward))), 24.0) * vGloss;
  vec3 light = vColor * (vec3(1.0, 0.95, 0.87) * sun * 1.7 + fill * 1.7 + vec3(0.2, 0.24, 0.34) * gleam)
    + vec3(1.0, 0.93, 0.82) * shine * 0.9;
  color = vec4(pow(1.0 - exp(-light * 1.5), vec3(1.0 / 2.2)), 1.0);
}`;
