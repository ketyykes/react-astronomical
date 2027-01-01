import { HOUR_SECONDS } from "./meteor-hour";

// 一顆流星是一個長方形，比軌跡多出一圈給光暈
export const METEOR_VERTEX = `#version 300 es
layout(location = 0) in vec4 aPath;
layout(location = 1) in vec3 aFlight;
uniform vec2 uUnit;
// 沿著軌跡與垂直軌跡的距離
out vec2 vPlace;
flat out float vLength;
flat out vec3 vFlight;
const float GLOW = 3.0;
void main() {
  vec2 path = aPath.zw - aPath.xy;
  vLength = max(length(path), 0.01);
  vFlight = aFlight;
  vec2 along = path / vLength;
  vPlace = vec2(gl_VertexID < 2 ? -GLOW : vLength + GLOW, gl_VertexID % 2 == 0 ? -GLOW : GLOW);
  vec2 position = aPath.xy + along * vPlace.x + vec2(-along.y, along.x) * vPlace.y;
  gl_Position = vec4(position * uUnit * vec2(1.0, -1.0), 0.0, 1.0);
}`;

export const METEOR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPlace;
flat in float vLength;
flat in vec3 vFlight;
uniform float uTime;
out vec4 color;
const float HOUR = ${HOUR_SECONDS}.0;

void main() {
  float age = uTime - vFlight.x;
  if (age < 0.0) discard;
  float brightness = vFlight.z;
  float progress = age / vFlight.y;
  float head = min(progress, 1.0) * vLength;
  float place = vPlace.x / vLength;
  // 中間粗、兩端尖
  float shape = smoothstep(0.0, 0.7, place) * (1.0 - smoothstep(0.8, 1.0, place));
  float passed = smoothstep(0.3, -0.3, vPlace.x - head);
  float across = vPlace.y * vPlace.y;

  // 亮起、燒完後慢慢暗掉
  float light = smoothstep(0.0, 0.25, progress) * exp(-max(age - vFlight.y, 0.0) * 4.0);
  float power = 0.7 + 1.1 * brightness;
  float width = 0.14 + 0.2 * brightness;
  float tail = passed * shape * (exp(-across / (width * width)) + 0.16 * exp(-across * 2.2) * brightness);
  tail *= exp(-max(head - vPlace.x, 0.0) / (vLength * 0.8));
  float gap = (vPlace.x - head) * (vPlace.x - head) + across;
  float ball = exp(-gap / (width * width * 2.5)) + 0.3 * brightness * exp(-gap * 0.9);
  ball *= 1.0 - smoothstep(0.9, 1.15, progress);

  // 飛過的地方留一條淡線，播完之前一起消失
  float trace = passed * shape * exp(-across / (0.03 + 0.05 * brightness)) * (0.45 + 0.4 * brightness);
  trace *= 1.0 - smoothstep(HOUR - 1.5, HOUR - 0.3, uTime);

  vec3 tint = mix(vec3(0.55, 0.95, 0.85), vec3(0.85, 0.93, 1.0), smoothstep(0.1, 0.7, place));
  vec3 result = tint * (tail * light * power + trace) + vec3(1.0, 0.98, 0.94) * ball * light * power;
  color = vec4(result, 0.0);
}`;
