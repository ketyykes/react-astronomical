import { HIGHEST_KM, LOWEST_KM, RADIUS_KM, SLOPE_SCALE } from "./terrain";

const LOWEST = (LOWEST_KM / RADIUS_KM).toFixed(6);
const HIGHEST = (HIGHEST_KM / RADIUS_KM).toFixed(6);

export const MARS_VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * 火星的座標：x 通過赤道與經度 0 度、z 通過北極，半徑是 1。
 * 整顆時直接求出球面；靠近時沿著視線前進，找出第一個碰到的地面，山才會擋住後面的東西
 */
export const MARS_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uCenter;
uniform float uFocal;
uniform vec3 uCamera, uRight, uUp, uForward, uSun;
// 靠近的程度、地形高度放大的倍數
uniform float uNear, uScale;
uniform sampler2D uColor, uRelief, uDetailColor, uDetailRelief;
// 細節的範圍（弧度：西、南、寬、高），uDetail 是細節出現的程度
uniform vec4 uBounds;
uniform float uDetail;
out vec4 color;

const float PI = 3.14159265;

vec2 getWholeUv(vec3 direction) {
  return vec2(atan(direction.y, direction.x) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(direction.z, -1.0, 1.0)) / PI);
}

vec2 getDetailUv(vec2 uv) {
  vec2 place = vec2((uv.x - 0.5) * 2.0 * PI, (0.5 - uv.y) * PI);
  vec2 inside = (place - uBounds.xy) / uBounds.zw;
  return vec2(inside.x, 1.0 - inside.y);
}

// 細節的邊緣逐漸淡入整顆的影像；涵蓋所有經度時左右不必淡出
float getDetailWeight(vec2 uv) {
  vec2 margin = min(uv, 1.0 - uv);
  float x = uBounds.z > 6.2 ? 1.0 : smoothstep(0.0, 0.12, margin.x);
  float y = uBounds.y + uBounds.w > 1.57 ? uv.y < 0.5 ? 1.0 : smoothstep(0.0, 0.12, margin.y) : smoothstep(0.0, 0.12, margin.y);
  return uDetail * x * y;
}

// 地形圖疊了三張：往東、往北的坡度與高度；夾在自己的範圍內才不會取到隔壁
float readRelief(sampler2D relief, vec2 uv, float part, float level) {
  float height = float(textureSize(relief, 0).y) / 3.0;
  float margin = 0.5 * exp2(level) / height;
  return textureLod(relief, vec2(uv.x, (clamp(uv.y, margin, 1.0 - margin) + part) / 3.0), level).r;
}

float decodeSlope(float value) {
  float amount = (value * 255.0 - 128.0) / ${SLOPE_SCALE.toFixed(1)};
  return sign(amount) * amount * amount;
}

// 地面的高度（火星半徑），已放大
float getHeight(vec3 direction) {
  vec2 uv = getWholeUv(direction);
  float value = readRelief(uRelief, uv, 2.0, 0.0);
  if (uDetail > 0.0) {
    vec2 inside = getDetailUv(uv);
    float weight = getDetailWeight(inside);
    if (weight > 0.0) value = mix(value, readRelief(uDetailRelief, inside, 2.0, 1.0), weight);
  }
  return mix(${LOWEST}, ${HIGHEST}, value) * uScale * uNear;
}

// 視線離球面最近與穿出的距離；沒碰到時 x 大於 y
vec2 intersect(vec3 ray, float radius) {
  float middle = -dot(uCamera, ray);
  float inside = radius * radius - dot(uCamera, uCamera) + middle * middle;
  if (inside < 0.0) return vec2(1.0, 0.0);
  float half_ = sqrt(inside);
  return vec2(middle - half_, middle + half_);
}

// 沿著視線前進到地面；沒碰到時為 -1
float march(vec3 ray) {
  float top = 1.0 + ${HIGHEST} * uScale * uNear;
  vec2 shell = intersect(ray, top);
  if (shell.x > shell.y || shell.y < 0.0) return -1.0;
  float from = max(shell.x, 0.0), at = from;
  float previous = at;
  for (int i = 0; i < 90; i++) {
    vec3 point = uCamera + ray * at;
    float radius = length(point);
    float gap = radius - 1.0 - getHeight(point / radius);
    if (gap < 0.00002 * (1.0 + at * 8.0)) {
      // 在前後兩步之間找出較準的位置
      float near = previous, far = at;
      for (int j = 0; j < 5; j++) {
        float middle = 0.5 * (near + far);
        vec3 half_ = uCamera + ray * middle;
        float size = length(half_);
        if (size - 1.0 - getHeight(half_ / size) < 0.0) far = middle;
        else near = middle;
      }
      return far;
    }
    previous = at;
    at += max(gap * 0.6, 0.00004);
    if (at > shell.y) return -1.0;
  }
  return at;
}

// 太陽的方向有沒有更高的地形擋住
float getShadow(vec3 point, vec3 normal) {
  float light = 1.0;
  vec3 start = point + normal * 0.0004;
  for (int i = 1; i <= 18; i++) {
    float away = 0.0009 * float(i) * (1.0 + 0.16 * float(i));
    vec3 at = start + uSun * away;
    float radius = length(at);
    light = min(light, 0.5 + 22.0 * (radius - 1.0 - getHeight(at / radius)) / away);
    if (light <= 0.0) return 0.0;
  }
  return clamp(light, 0.0, 1.0);
}

vec3 toLinear(vec3 value) { return pow(value, vec3(2.2)); }

void main() {
  vec2 offset = (gl_FragCoord.xy - uCenter) / uFocal;
  vec3 ray = normalize(uForward + offset.x * uRight + offset.y * uUp);
  // 視線離火星中心最近的距離，球面邊緣一個像素寬的範圍逐漸透明
  float along = max(-dot(uCamera, ray), 0.0);
  float closest = length(uCamera + ray * along);
  float coverage = 1.0;
  float hit;
  if (uNear > 0.0) {
    hit = march(ray);
    coverage = hit < 0.0 ? 0.0 : 1.0;
  } else {
    coverage = clamp((1.0 - closest) * uFocal / along + 0.5, 0.0, 1.0);
    hit = coverage > 0.0 ? along - sqrt(max(1.0 - closest * closest, 0.0)) : -1.0;
  }

  // 大氣：太陽照得到的邊緣外有薄薄一層光，示意
  vec3 edge = normalize(uCamera + ray * along);
  float day = smoothstep(-0.25, 0.35, dot(edge, uSun));
  float thickness = mix(0.012, 0.0065 * uScale, uNear);
  float outside = max(closest - 1.0, 0.0);
  vec3 glow = vec3(0.62, 0.44, 0.33) * exp(-outside / thickness) * 0.22 * day;
  glow += vec3(0.35, 0.42, 0.5) * exp(-outside / (thickness * 0.35)) * 0.1 * day;
  if (along <= 0.0) glow = vec3(0.0);

  vec3 light = glow;
  float alpha = clamp(max(glow.r, max(glow.g, glow.b)) * 2.0, 0.0, 1.0);
  if (coverage > 0.0) {
    vec3 point = uCamera + ray * hit;
    vec3 up = normalize(point);
    vec2 uv = getWholeUv(up);
    float facing = max(-dot(ray, up), 0.03);

    // 一個像素涵蓋多少地面，決定貼圖縮小的程度；讓顯示卡自己推算時換日線會出現接縫
    float footprint = hit / uFocal / sqrt(facing);
    float texel = PI / float(textureSize(uColor, 0).y);
    float reliefTexel = PI / (float(textureSize(uRelief, 0).y) / 3.0);
    vec3 albedo = textureLod(uColor, uv, max(0.0, log2(footprint / texel))).rgb;
    float level = max(0.0, log2(footprint / reliefTexel));
    vec2 slope = vec2(decodeSlope(readRelief(uRelief, uv, 0.0, level)), decodeSlope(readRelief(uRelief, uv, 1.0, level)));
    if (uDetail > 0.0) {
      vec2 inside = getDetailUv(uv);
      float weight = getDetailWeight(inside);
      if (weight > 0.0) {
        float size = uBounds.w / float(textureSize(uDetailColor, 0).y);
        float fine = max(0.0, log2(footprint / size));
        albedo = mix(albedo, textureLod(uDetailColor, inside, fine).rgb, weight);
        slope = mix(slope, vec2(decodeSlope(readRelief(uDetailRelief, inside, 0.0, fine)), decodeSlope(readRelief(uDetailRelief, inside, 1.0, fine))), weight);
      }
    }
    albedo = toLinear(albedo);
    // 顏色的對比加強，偏回望遠鏡裡看到的橘紅色
    albedo = max(mix(vec3(dot(albedo, vec3(0.3, 0.6, 0.1))), albedo, 1.35), 0.0) * vec3(1.1, 0.9, 0.72);

    vec3 east = normalize(vec3(-up.y, up.x, 1e-6));
    vec3 north = cross(up, east);
    vec3 normal = normalize(up - uScale * (slope.x * east + slope.y * north));
    float height = dot(up, uSun);
    // 塵土的表面往回反光，整顆時邊緣不會太暗
    float incidence = max(dot(normal, uSun), 0.0) * smoothstep(-0.06, 0.1, height);
    float seen = max(dot(normal, -ray), 0.1);
    float lit = mix(incidence, 2.0 * incidence / (incidence + seen), 0.45);
    if (uNear > 0.5 && lit > 0.0) lit *= mix(1.0, getShadow(point, up), smoothstep(0.5, 1.0, uNear));
    // 影子裡有天空散射的光
    float sky = 0.035 + 0.07 * uNear * smoothstep(-0.1, 0.3, height);
    vec3 ground = albedo * (vec3(1.0, 0.95, 0.88) * lit * 2.1 + vec3(1.0, 0.78, 0.62) * sky);

    // 大氣讓遠處與邊緣變淡
    float slant = 1.0 - exp(-0.018 / facing - uNear * 0.35 * max(hit - 0.3, 0.0));
    vec3 haze = vec3(0.56, 0.36, 0.25) * (0.05 + 0.8 * smoothstep(-0.1, 0.5, height));
    ground = mix(ground, haze, clamp(slant, 0.0, 0.85));
    light = mix(light, ground, coverage);
    alpha = mix(alpha, 1.0, coverage);
  }

  light = 1.0 - exp(-light * 1.45);
  float noise = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  color = vec4(min(pow(light, vec3(1.0 / 2.2)) + noise, alpha), alpha);
}`;
