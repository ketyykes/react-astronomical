import { NOISE, TABLE_LOOKUP, VIEW_UNIFORMS } from "@/lib/webgl/lens-shaders";

// 盤面內緣在最內穩定圓軌道，單位為史瓦西半徑
const DISK_RANGE = `
const float INNER = 3.0;
const float OUTER = 12.0;
`;

/** 盤面的紋路：橫軸是繞行的角度，縱軸是半徑；只在一開始執行一次 */
export const DISK_TEXTURE_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uSize;
out vec4 color;
const float PI = 3.141592653589793;
${DISK_RANGE}
${NOISE}

void main() {
  vec2 position = gl_FragCoord.xy / uSize;
  float angle = 2.0 * PI * position.x;
  float radius = mix(INNER, OUTER, position.y);
  // 繞一圈後接得起來；沿著軌道拉長，徑向較細
  vec2 circle = vec2(cos(angle), sin(angle));
  float cloud = fbm(vec3(circle * 1.6, radius * 1.1), 1.0, 5, 11.0);
  float thread = fbm(vec3(circle * 2.4, radius * 5.0), 1.0, 5, 37.0);
  color = vec4(clamp(0.5 + 1.5 * (0.45 * cloud + 0.55 * thread - 0.5), 0.0, 1.0));
}`;

/** 每個像素的視線最多穿過盤面三次，由近到遠疊上顏色 */
export const DISK_FRAGMENT = `#version 300 es
${VIEW_UNIFORMS}
uniform sampler2D uInverseRadii;
uniform sampler2D uTexture;
uniform float uDistance;
uniform bool uHasDoppler;
uniform bool uIsReduced;
// 兩層紋路各自的年齡、起始角度與比重
uniform vec3 uLayers[2];
out vec4 color;
${DISK_RANGE}
// 盤面旋轉軸，由這個方向看下去是逆時針；畫面左側朝觀察者轉來
const vec3 AXIS = vec3(0.0, -1.0, 0.0);
${TABLE_LOOKUP}

float getAngularSpeed(float radius) {
  return sqrt(0.5 / (radius * radius * radius));
}

// 內圈轉得快，紋路會愈捲愈細，因此讓兩層紋路輪流淡出後重來
float getDensity(float radius, float angle, float footprint) {
  float speed = getAngularSpeed(radius);
  float height = (radius - INNER) / (OUTER - INNER);
  vec2 size = vec2(textureSize(uTexture, 0));
  float sum = 0.0;
  float power = 0.0;
  for (int i = 0; i < 2; i++) {
    vec3 layer = uLayers[i];
    // 半徑差一點，角度就差很多
    float shear = 1.5 * speed / radius * layer.x;
    float texels = footprint * max(size.y / (OUTER - INNER), 0.3 * shear * size.x / (2.0 * PI));
    float turn = (angle - speed * layer.x + layer.y) / (2.0 * PI);
    sum += layer.z * (textureLod(uTexture, vec2(turn, height), log2(max(texels, 1.0))).r - 0.5);
    power += layer.z * layer.z;
  }
  return clamp(0.5 + sum / sqrt(power), 0.0, 1.0);
}

// 越亮越接近白色，越暗越紅；heat 越大整體越白，超過 1 略偏藍
vec3 getColor(float level, float heat) {
  vec3 exponents = mix(vec3(0.6, 1.45, 3.2), vec3(0.6, 0.95, 1.6), clamp(heat, 0.0, 1.0));
  exponents = mix(exponents, vec3(0.8, 0.72, 0.68), clamp((heat - 1.0) / 0.5, 0.0, 1.0));
  return pow(vec3(level), exponents);
}

// 預乘透明度的顏色
vec4 getDisk(vec3 view, float pixel) {
  float cosine = dot(view, uCenter);
  vec3 perpendicular = view - uCenter * cosine;
  float sine = length(perpendicular);
  float viewAngle = atan(sine, cosine);
  vec3 outward = perpendicular / max(sine, 1e-7);
  bool isCaptured = viewAngle < uCriticalAngle;
  float ratio;
  ivec2 rows = getRows(viewAngle, isCaptured, ratio);
  float endAngle = getEndValue(rows, ratio);
  if (!isCaptured) endAngle = PI - endAngle;

  // 光子的角動量在旋轉軸上的分量，除以能量
  float redshift = sqrt(1.0 - 1.0 / uDistance);
  float momentum = uDistance / redshift * dot(cross(uCenter, view), AXIS);

  // 視線每轉半圈穿過盤面一次
  float phi = atan(dot(AXIS, uCenter), dot(AXIS, outward));
  if (phi <= 0.0) phi += PI;
  int last = textureSize(uInverseRadii, 0).x - 1;
  vec3 light = vec3(0.0);
  float transmitted = 1.0;
  for (int i = 0; i < 3 && phi < endAngle; i++, phi += PI) {
    float column = phi / endAngle * float(last);
    int left = min(int(column), last - 1);
    float from = mix(
      texelFetch(uInverseRadii, ivec2(left, rows.x), 0).r,
      texelFetch(uInverseRadii, ivec2(left, rows.y), 0).r, ratio);
    float to = mix(
      texelFetch(uInverseRadii, ivec2(left + 1, rows.x), 0).r,
      texelFetch(uInverseRadii, ivec2(left + 1, rows.y), 0).r, ratio);
    float inverse = mix(from, to, column - float(left));
    if (inverse >= 1.0 / INNER || inverse <= 1.0 / OUTER) continue;

    float radius = 1.0 / inverse;
    vec3 position = radius * (outward * sin(phi) - uCenter * cos(phi));
    // 視線與盤面夾角的正弦；夾角越小，一個像素涵蓋的盤面越長
    float slope = (to - from) * float(last) / endAngle;
    float tilt = abs(dot(AXIS, uCenter * sin(phi) + outward * cos(phi)));
    float grazing = inverse * tilt / length(vec2(slope, inverse));
    float footprint = pixel * length(position + uDistance * uCenter) / sqrt(max(grazing, 0.02));
    float density = getDensity(radius, atan(position.z, position.x), footprint);

    float edge = smoothstep(INNER, INNER + 0.35, radius) * (1.0 - smoothstep(OUTER - 3.5, OUTER, radius + 3.0 * (density - 0.4)));
    float alpha = edge * mix(0.8, 1.0, density);
    float brightness = 5.0 * pow(INNER * inverse, 2.0) * (0.05 + 3.0 * pow(density, 2.5));
    // 繞過半圈以上才抵達的光形成光子環；細到不容易看見，因此特別加亮
    brightness *= 1.0 + 15.0 * smoothstep(4.0, 5.5, phi);
    float heat = 1.05 * pow(INNER * inverse, 0.75) + 0.35 * (density - 0.5);
    if (uHasDoppler) {
      // 觀察到的頻率與氣體發出的頻率之比，包含都卜勒效應與重力紅移；亮度與四次方成正比
      float shift = sqrt(1.0 - 1.5 * inverse) / (redshift * (1.0 - getAngularSpeed(radius) * momentum));
      brightness *= pow(shift, 4.0);
      // 顏色只做有限度的偏移，否則大半是看不見的光
      heat += 0.3 * clamp(log2(shift), -1.5, 1.2);
    }
    // 對數的亮度曲線：明暗可以相差上千倍，亮側仍保有細節
    float level = min(log(1.0 + 6.0 * brightness) / 5.7, 1.0);
    light += transmitted * alpha * getColor(level, heat);
    transmitted *= 1.0 - alpha;
  }
  return vec4(light, 1.0 - transmitted);
}

void main() {
  vec2 screen = gl_FragCoord.xy - 0.5 * uResolution;
  vec3 middle = normalize(uCamera * vec3(screen / uFocal, 1.0));
  float pixel = 1.0 / (uFocal * length(vec3(screen / uFocal, 1.0)));
  // 光子環比一個像素還細，附近多取幾點
  float viewAngle = atan(length(cross(middle, uCenter)), dot(middle, uCenter));
  bool isNearRing = abs(viewAngle - uCriticalAngle) < 4.0 * pixel;
  int count = isNearRing ? 16 : 4;
  if (uIsReduced) count = isNearRing ? 6 : 1;

  vec4 sum = vec4(0.0);
  for (int i = 0; i < count; i++) {
    // 均勻散布在像素內的取樣點
    vec2 offset = count == 1 ? vec2(0.0) : fract(0.5 + float(i) * vec2(0.7548776662, 0.5698402910)) - 0.5;
    sum += getDisk(normalize(uCamera * vec3((screen + offset) / uFocal, 1.0)), pixel);
  }
  color = sum / float(count);
}`;
