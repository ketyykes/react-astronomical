// uAxes 的三欄依序是畫面右方、上方與背後（赤道座標）；uUnit 是一個單位的大小（裁切空間）；uFocal 是焦距
const CAMERA = `
uniform mat3 uAxes;
uniform vec2 uUnit;
uniform float uFocal;`;

/** 連線畫成有寬度的細長方形；每座的亮度不同 */
export const LINE_VERTEX = `#version 300 es
// 這一端與另一端的方向；在哪一側（-1 或 1）與哪個星座
layout(location = 0) in vec3 aHere;
layout(location = 1) in vec3 aThere;
layout(location = 2) in vec2 aSide;
${CAMERA}
uniform float uLevel[88];
// 畫布的寬、高（CSS 像素）
uniform vec2 uSize;
out float vSide, vLevel;

const float NEAR = -0.06;

void main() {
  gl_Position = vec4(9.0);
  // 由另一端看過來左右相反，漸層要維持同一個方向
  vSide = (gl_VertexID & 2) == 0 ? aSide.x : -aSide.x;
  vLevel = uLevel[int(aSide.y)];
  vec3 here = aHere * uAxes, there = aThere * uAxes;
  if (here.z > NEAR && there.z > NEAR) return;
  // 在鏡頭後面的一端縮到前面
  if (here.z > NEAR) here = mix(there, here, (NEAR - there.z) / (here.z - there.z));
  if (there.z > NEAR) there = mix(here, there, (NEAR - here.z) / (there.z - here.z));
  // 恆星旁邊留空，不和光點黏在一起
  here = mix(here, there, min(0.3, 0.011 / max(1e-4, distance(here, there))));
  vec2 a = here.xy / -here.z * uFocal * uUnit;
  vec2 b = there.xy / -there.z * uFocal * uUnit;
  vec2 along = normalize((b - a) * uSize + vec2(1e-5, 0.0));
  // 亮起來的線比較粗
  float wide = mix(1.1, 1.9, smoothstep(0.3, 1.0, vLevel));
  gl_Position = vec4(a + vec2(-along.y, along.x) * aSide.x * wide * 2.0 / uSize, 0.0, 1.0);
}`;

export const LINE_FRAGMENT = `#version 300 es
precision mediump float;
in float vSide, vLevel;
out vec4 color;
void main() {
  float soft = 1.0 - smoothstep(0.3, 1.0, abs(vSide));
  vec3 light = mix(vec3(0.30, 0.46, 0.78), vec3(0.72, 0.88, 1.0), smoothstep(0.3, 1.0, vLevel));
  color = vec4(light * soft * vLevel, 0.0);
}`;

/** 一張圖是天球前的一塊平面，由三顆恆星定出位置 */
export const ART_VERTEX = `#version 300 es
${CAMERA}
uniform mat3 uPlane;
out vec2 vSpot;
void main() {
  vSpot = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec3 view = (uPlane * vec3(vSpot, 1.0)) * uAxes;
  // 鏡頭後面的部分由顯示卡裁掉
  gl_Position = vec4(view.xy * uFocal * uUnit, 0.0, -view.z);
}`;

export const ART_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uArt;
// 0 是還沒亮，1 是全亮
uniform float uGlow;
in vec2 vSpot;
out vec4 color;
void main() {
  float ink = texture(uArt, vSpot).r;
  // 圖的四周淡出，不會露出方形的邊
  vec2 edge = smoothstep(vec2(0.0), vec2(0.03), vSpot) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - vSpot);
  ink = max(0.0, ink - 0.02) * edge.x * edge.y;
  // 由中間往外亮起來
  float reveal = smoothstep(0.0, 0.3, uGlow * 1.15 - length(vSpot - 0.5));
  vec3 faint = vec3(0.16, 0.28, 0.62) * ink * 0.34;
  vec3 bright = mix(vec3(0.2, 0.42, 1.0), vec3(0.88, 0.94, 1.0), smoothstep(0.2, 0.75, ink)) * ink * 1.2;
  // 亮起來的那一圈比較亮
  float rim = reveal * (1.0 - reveal) * 4.0 * step(uGlow, 0.98);
  color = vec4(mix(faint, bright, reveal) + vec3(0.5, 0.75, 1.0) * ink * rim * 0.8, 0.0);
}`;
