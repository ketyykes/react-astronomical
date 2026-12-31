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
precision highp float;
uniform sampler2D uDay, uNight;
uniform mat3 uAxes;
// 太陽的方向，以及太陽與觀察者的中間（反光的方向）
uniform vec3 uSun, uHalfway;
// 地球半徑是幾個像素；圓盤中央一個像素是日間貼圖的幾個點；夜間貼圖較大，要多縮幾層
uniform float uPixels, uTexels, uNightLevel;
in vec2 vPosition;
out vec4 color;
const float PI = 3.14159265;
const vec3 AIR = vec3(0.22, 0.5, 1.0);

// 地球邊緣外的一圈大氣，只有照到太陽的那一側亮；晨昏的方向偏橘
vec3 getHalo(float radius, float limb) {
  float height = radius - 1.0;
  vec3 dusk = vec3(1.0, 0.45, 0.18) * exp(-limb * limb * 60.0) * 0.22;
  vec3 halo = (AIR * smoothstep(-0.28, 0.4, limb) + dusk) * (0.75 * exp(-height * 42.0) + 0.12 * exp(-height * 11.0));
  halo += AIR * 0.05 * exp(-height * 60.0);
  return pow(halo * smoothstep(0.4, 0.2, height), vec3(0.625));
}

vec3 getSurface(vec2 disc) {
  float depth = sqrt(max(0.0, 1.0 - dot(disc, disc)));
  vec3 normal = uAxes * vec3(disc, depth);
  vec2 uv = vec2(0.5 + atan(normal.y, normal.x) / (2.0 * PI), 0.5 - asin(clamp(normal.z, -1.0, 1.0)) / PI);
  // 接縫處的導數會突然變大，因此自己算要用哪一層；只取最接近的一層，沒有顯示卡時快一倍以上，看不出差別
  float level = log2(max(1.0, uTexels / mix(0.45, 1.0, depth))) + 0.5;
  vec3 ground = textureLod(uDay, uv, floor(level)).rgb;
  ground *= ground;
  float ocean = smoothstep(0.03, 0.09, ground.b - max(ground.r, ground.g));
  float height = dot(normal, uSun);
  // 斜著看時大氣較厚
  float slant = 1.0 - depth;
  float haze = slant * slant * slant;
  float airLight = smoothstep(-0.2, 0.35, height);
  vec3 surface = AIR * haze * 0.05;

  if (height > -0.02) {
    // 原圖的海是單一的亮藍色，壓暗才像從太空看到的樣子
    vec3 albedo = mix(ground * 1.1, vec3(0.004, 0.019, 0.055), ocean);
    vec3 sunlight = mix(vec3(1.0, 0.55, 0.32), vec3(1.0, 0.98, 0.95), smoothstep(0.0, 0.3, height));
    float day = smoothstep(-0.02, 0.2, height) * (0.25 + 0.95 * max(0.0, height));
    // 海面反射的陽光
    float mirror = max(0.0, dot(normal, uHalfway));
    float glint = (0.05 * pow(mirror, 70.0) + 0.5 * pow(mirror, 900.0)) * smoothstep(0.0, 0.15, height);
    surface += sunlight * (albedo * day * 1.5 + glint * ocean);
  }
  if (height < 0.04) {
    // 夜側：城市燈光，陸地留一點微光看得出輪廓
    float city = textureLod(uNight, uv, floor(level + uNightLevel)).r;
    float night = 1.0 - smoothstep(-0.16, 0.04, height);
    surface += night * (vec3(1.0, 0.72, 0.36) * max(0.0, city * city - 0.02) * 3.6
      + vec3(0.32, 0.5, 1.0) * mix(ground.g * 0.1 + 0.012, 0.0095, ocean));
  }
  return mix(surface, AIR * 0.75, haze * 0.7 * airLight) + AIR * 0.03 * airLight;
}

void main() {
  float radius = length(vPosition);
  if (radius > 1.4) discard;
  float edge = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  vec3 light = vec3(0.0);
  if (edge > 0.0) light = sqrt(min(getSurface(vPosition / max(1.0, radius)), 1.0)) * edge;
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
