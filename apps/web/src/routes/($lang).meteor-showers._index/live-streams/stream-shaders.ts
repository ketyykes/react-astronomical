// 塵埃帶：每一顆照著軌道的表往前走，uTable 的每一列是一條軌道，每一格相隔相同的時間
export const DUST_VERTEX = `#version 300 es
// 起點（0–1），以及離軌道多遠（三個方向，約 −2 到 2）
layout(location = 0) in vec4 aDust;
precision highp float;
uniform highp sampler2D uTable;
uniform mat3 uAxes;
uniform vec3 uPosition;
uniform vec2 uUnit;
uniform float uFocal, uRatio, uRow, uPassed, uSpread, uBright, uSize;
out float vAlpha;
void main() {
  float size = float(textureSize(uTable, 0).x - 1);
  float place = fract(aDust.x + uPassed) * size;
  int cell = int(place);
  vec3 from = texelFetch(uTable, ivec2(cell, int(uRow)), 0).xyz;
  vec3 to = texelFetch(uTable, ivec2(cell + 1, int(uRow)), 0).xyz;
  vec3 spot = mix(from, to, fract(place));
  float away = length(spot);
  // 離太陽愈遠散得愈開
  spot += aDust.yzw * uSpread * (0.55 + 0.45 * away);
  vec3 seen = (spot - uPosition) * uAxes;
  gl_PointSize = 0.0;
  gl_Position = vec4(9.0);
  vAlpha = 0.0;
  if (seen.z > -0.05) return;
  gl_Position = vec4(seen.xy / -seen.z * uFocal * uUnit, 0.0, 1.0);
  // 近的大、遠的小；太小的改成變暗
  float wide = uSize * uFocal / -seen.z * 0.0042;
  gl_PointSize = max(1.0, wide * uRatio);
  // 塵埃反射陽光，離太陽愈近愈亮；兩端逐漸消失
  vAlpha = uBright * min(1.0, wide * uRatio) * min(1.6, 1.3 / (0.35 + away))
    * smoothstep(4.3, 2.6, away) * (0.55 + 0.45 * sin(aDust.x * 9173.0));
}`;

export const DUST_FRAGMENT = `#version 300 es
precision mediump float;
in float vAlpha;
uniform vec3 uColor;
out vec4 color;
void main() {
  float radius = length(gl_PointCoord * 2.0 - 1.0);
  color = vec4(uColor * vAlpha * max(0.0, exp(-radius * radius * 3.2) - 0.04), 0.0);
}`;

// 從地球旁邊看：塵埃由輻射點的方向平行飛來，進入大氣層時發亮
export const STREAK_VERTEX = `#version 300 es
// 在飛行方向上的起點（0–1）、橫向的位置（地球半徑）與亮度
layout(location = 0) in vec4 aStreak;
precision highp float;
uniform mat3 uAxes;
uniform vec3 uPosition, uRadiant, uSide, uRise;
uniform vec2 uCenter, uUnit;
uniform float uFocal, uMoved, uLength;
out vec3 vColor;
out vec2 vLine;
const float SPAN = 9.0;
// 大氣層發亮的高度，畫得比實際高，才看得出來
const float AIR = 1.022;

// 這一點是不是被地球擋住
float getHidden(vec3 spot) {
  vec3 ray = spot - uPosition;
  float far = length(ray);
  ray /= far;
  float along = -dot(uPosition, ray);
  vec3 nearest = uPosition + along * ray;
  return along < far && dot(nearest, nearest) < 0.998 ? 1.0 : 0.0;
}

void main() {
  float side = float(gl_VertexID & 1) * 2.0 - 1.0;
  float tail = float(gl_VertexID >> 1);
  vec3 across = uSide * aStreak.y + uRise * aStreak.z;
  float offset = length(aStreak.yz);
  // 離輻射點愈遠愈小，往地球的方向走
  float head = SPAN * (0.5 - fract(aStreak.x + uMoved / SPAN));
  float entry = offset < AIR ? sqrt(AIR * AIR - offset * offset) : -99.0;
  // 進入大氣之後就燒完了
  float burned = step(head, entry - 0.02) * step(offset, AIR);
  // 一進入大氣就亮起來，接著慢慢變暗
  float past = entry - head;
  float glow = (past < 0.0 ? exp(-past * past * 900.0) : exp(-past * 4.0)) * step(offset, AIR);
  float reach = mix(uLength, uLength * 0.8, glow);
  vec3 spot = across + uRadiant * (max(head, entry) + tail * reach);
  vec3 seen = (spot - uPosition) * uAxes;
  vec3 ahead = (spot + uRadiant * 0.05 - uPosition) * uAxes;
  vLine = vec2(1.0 - tail, side);
  vColor = vec3(0.0);
  gl_Position = vec4(9.0);
  if (seen.z > -0.25 || ahead.z > -0.2) return;
  vec2 at = seen.xy / -seen.z * uFocal;
  vec2 heading = ahead.xy / -ahead.z * uFocal - at;
  vec2 normal = normalize(vec2(-heading.y, heading.x) + 1e-5);
  float near = clamp(3.2 / -seen.z, 0.25, 2.2);
  float thick = mix(0.75, 2.1, glow) * near + 0.35;
  gl_Position = vec4(uCenter + (at + normal * side * thick) * uUnit, 0.0, 1.0);
  float edge = smoothstep(0.5, 0.36, abs(head / SPAN)) * smoothstep(-0.25, -1.2, seen.z);
  float dust = 0.5 * (1.0 - burned) * min(1.3, near);
  vColor = (mix(vec3(1.0, 0.80, 0.55), vec3(0.72, 1.0, 0.86), glow) * (dust + 3.2 * glow))
    * edge * aStreak.w * (1.0 - getHidden(spot));
}`;

export const STREAK_FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vColor;
in vec2 vLine;
out vec4 color;
void main() {
  float soft = 1.0 - vLine.y * vLine.y;
  color = vec4(vColor * soft * vLine.x * vLine.x, 0.0);
}`;
