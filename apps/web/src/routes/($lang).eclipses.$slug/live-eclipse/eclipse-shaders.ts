import { MAX_BEADS } from "./beads";
import { LIMB_COLUMNS } from "./limb";

// 月面貼圖涵蓋的經度範圍（度），與 scripts/generate-moon-relief.ts 相同
const SPAN = 200;
// 日冕貼圖的邊緣離太陽中心幾個太陽半徑
export const CORONA_EXTENT = 6;

export const VERTEX = `#version 300 es
// 畫面中央到右緣與上緣的距離，單位是被遮天體的半徑
uniform vec2 uExtent;
out vec2 vPoint;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  gl_Position = vec4(corner, 0.0, 1.0);
  vPoint = corner * uExtent;
}`;

const COMMON = `#version 300 es
precision highp float;
in vec2 vPoint;
out vec4 color;

// 抖動一點亮度，深色的漸層才不會出現色帶
vec4 finish(vec3 light) {
  float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  return vec4(pow(clamp(light, 0.0, 1.0), vec3(1.0 / 2.2)) + noise / 255.0, 1.0);
}`;

const SURFACE = `
uniform sampler2D uSurface;
// 月面正中央的經緯度（弧度）
uniform vec2 uFace;

vec2 rotate(vec2 point, float angle) {
  float s = sin(angle), c = cos(angle);
  return vec2(c * point.x - s * point.y, s * point.x + c * point.y);
}

// 月面的反照率；point 在月面半徑為 1 的圓內，上方是月面的北方
vec3 getSurface(vec2 point) {
  point /= max(length(point) / 0.995, 1.0);
  float depth = sqrt(1.0 - dot(point, point));
  vec2 s = sin(uFace), c = cos(uFace);
  vec3 position = point.x * vec3(c.x, 0.0, -s.x)
    + point.y * vec3(-s.y * s.x, c.y, -s.y * c.x)
    + depth * vec3(c.y * s.x, s.y, c.y * c.x);
  float latitude = asin(clamp(position.y, -1.0, 1.0));
  float longitude = atan(position.x, position.z);
  vec2 uv = vec2(degrees(longitude) / ${SPAN.toFixed(1)} + 0.5, 0.5 - degrees(latitude) / 180.0);
  return pow(texture(uSurface, uv).rgb, vec3(2.4));
}`;

/** 日冕只畫一次：亮度隨距離變暗的速度依實測公式，流光的形狀是示意 */
export const CORONA_FRAGMENT = `${COMMON}
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0.0, 1.0);
  return mix(
    mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
    mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y),
    f.z);
}

// 角度、長度與寬度：赤道附近長、兩極短
const vec3 STREAMERS[9] = vec3[9](
  vec3(5.0, 1.0, 9.0), vec3(-21.0, 0.62, 8.0), vec3(33.0, 0.5, 8.0),
  vec3(58.0, 0.22, 7.0), vec3(150.0, 0.6, 9.0), vec3(177.0, 1.0, 9.0),
  vec3(203.0, 0.55, 8.0), vec3(229.0, 0.34, 8.0), vec3(299.0, 0.24, 7.0));

void main() {
  float radius = max(length(vPoint), 0.9);
  float angle = degrees(atan(vPoint.y, vPoint.x));
  vec2 around = normalize(vPoint);

  // 白光日冕的平均亮度（Baumbach 公式），以日面邊緣為 1
  float base = (0.0532 * pow(radius, -2.5) + 1.425 * pow(radius, -7.0) + 2.565 * pow(radius, -17.0)) / 4.043;

  float reach = 0.0;
  for (int i = 0; i < 9; i++) {
    float offset = mod(angle - STREAMERS[i].x + 540.0, 360.0) - 180.0;
    // 流光往外收窄成尖
    float width = STREAMERS[i].z * (0.5 + 1.2 / (radius * radius));
    reach += STREAMERS[i].y * exp(-offset * offset / (2.0 * width * width));
  }
  // 沿著磁力線的細絲，越往外越直
  float threads = 0.0, weight = 0.5;
  for (int i = 0; i < 4; i++) {
    float scale = 7.0 * pow(2.1, float(i));
    threads += weight * noise(vec3(around * scale, radius * (1.1 - 0.2 * float(i)) + float(i) * 17.0));
    weight *= 0.58;
  }
  threads = threads / 0.97;
  // 兩極的羽狀細絲
  float polar = smoothstep(0.75, 0.97, abs(around.y));
  float plume = 0.6 + 0.4 * smoothstep(0.35, 0.7, noise(vec3(around * 46.0, 3.0)));

  float outward = smoothstep(1.0, 1.9, radius);
  float shape = mix(1.0, 0.1 + 2.3 * reach, outward);
  shape *= mix(1.0, 0.45 + 1.1 * threads, smoothstep(1.0, 1.35, radius));
  shape *= mix(1.0, plume, polar * smoothstep(1.0, 1.2, radius));
  // 眼睛看得到的亮度範圍比螢幕大得多，壓縮之後才看得到外側
  float light = pow(base * shape, 0.62) * 1.75;
  light *= 1.0 - smoothstep(0.62, 1.0, length(vPoint) / ${CORONA_EXTENT.toFixed(1)});
  color = vec4(vec3(light), 1.0);
}`;

export const SOLAR_FRAGMENT = `${COMMON}
${SURFACE}
uniform sampler2D uLimb, uCorona;
// 月亮的位置與半徑；月面北方與太陽北極的方向，由上方順時針量（弧度）
uniform vec2 uMoon;
uniform float uCover, uMoonAngle, uSunAngle;
// 每個太陽半徑有幾個像素
uniform float uPixels;
// 還看得到的陽光占整個太陽的比例
uniform float uLight;
uniform vec3 uSky, uMoonColor, uSunColor;
uniform vec3 uBeads[${MAX_BEADS}];
uniform int uBeadCount;

const float TURN = 6.2831853;

float getLimb(float angle) {
  float x = fract(angle / TURN) * ${LIMB_COLUMNS.toFixed(1)};
  int column = int(x);
  float from = texelFetch(uLimb, ivec2(column % ${LIMB_COLUMNS}, 0), 0).r;
  float to = texelFetch(uLimb, ivec2((column + 1) % ${LIMB_COLUMNS}, 0), 0).r;
  return mix(from, to, fract(x));
}

// 日珥：角度、寬度與高度，示意
const vec3 PROMINENCES[8] = vec3[8](
  vec3(0.62, 0.05, 0.062), vec3(1.34, 0.07, 0.05), vec3(1.95, 0.1, 0.035), vec3(2.6, 0.03, 0.03),
  vec3(3.6, 0.035, 0.04), vec3(4.4, 0.08, 0.07), vec3(5.05, 0.05, 0.045), vec3(5.6, 0.045, 0.03));

float getProminence(float angle, float height) {
  // 太陽表面外薄薄一層的色球
  float amount = exp(-height / 0.0035) * 0.9;
  for (int i = 0; i < 8; i++) {
    float offset = (mod(angle - PROMINENCES[i].x + 9.424778, TURN) - 3.1415927) / PROMINENCES[i].y;
    float top = PROMINENCES[i].z * (1.0 - offset * offset);
    float wisp = 0.72 + 0.28 * sin(offset * 9.0 + height * 190.0 + float(i) * 2.0);
    // 拱形中間較淡
    float arch = 0.75 + 0.25 * smoothstep(0.35, 0.9, height / max(top, 1e-4));
    amount = max(amount, step(abs(offset), 1.0) * smoothstep(0.0, 0.35, 1.0 - height / max(top, 1e-4)) * wisp * arch);
  }
  return amount;
}

void main() {
  float radius = length(vPoint);
  vec2 toMoon = vPoint - uMoon;
  float moonRadius = length(toMoon);
  float moonEdge = uCover * (1.0 + getLimb(atan(toMoon.x, toMoon.y) - uMoonAngle));
  float moon = clamp((moonEdge - moonRadius) * uPixels + 0.5, 0.0, 1.0);
  float sun = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);

  // 陽光只剩千分之幾時，眼睛與相機才適應得過來，看得到日冕
  float adapted = 1.0 - smoothstep(0.0002, 0.006, uLight);
  float closing = 1.0 - smoothstep(0.004, 0.06, uLight);

  // 太陽後方到月亮前方，由遠到近
  vec3 light = uSky;
  if (adapted > 0.0 && radius > 0.9) {
    vec2 tilted = rotate(vPoint, uSunAngle);
    vec3 corona = vec3(0.86, 0.94, 1.06) * texture(uCorona, tilted / ${(2 * CORONA_EXTENT).toFixed(1)} + 0.5).r;
    // 有陽光漏出來時，相對之下日冕較暗
    light += corona * adapted * mix(1.0, 0.5, smoothstep(0.0, 0.0002, uLight));
  }
  float pinkness = 1.0 - smoothstep(0.0006, 0.012, uLight);
  if (pinkness > 0.0 && radius < 1.09) {
    float angle = atan(vPoint.x, vPoint.y) - uSunAngle;
    float amount = getProminence(angle, max(radius - 1.0, 0.0)) * (1.0 - sun);
    light = mix(light, vec3(2.2, 0.22, 0.5), clamp(amount * 1.4 * pinkness, 0.0, 1.0));
  }

  // 太陽邊緣比中央暗，也比較紅
  float edge = 1.0 - sqrt(max(1.0 - radius * radius, 0.0));
  vec3 disc = uSunColor * vec3(2.9, 2.35, 1.2) * (1.0 - vec3(0.45, 0.6, 0.78) * edge);

  vec3 shade = uMoonColor;
  if (adapted > 0.0 && moon > 0.0) {
    // 全食時月面被地球照亮，實際上非常暗，這裡調亮了
    shade += getSurface(rotate(toMoon / uCover, uMoonAngle)) * vec3(0.55, 0.72, 1.0) * 0.03 * adapted;
  }
  light = mix(light, disc, sun);
  light = mix(light, shade, moon);
  // 細到不足一個像素的亮邊，依露出的比例加亮
  float sliver = max(sun - moon, 0.0);
  light += disc * sliver * closing * 16.0;

  // 空氣與眼睛裡的散射：陽光多時是太陽周圍的一圈，快遮住時集中在漏光的地方
  float daylight = sqrt(uLight) * smoothstep(0.002, 0.08, uLight);
  // 在太陽邊緣平滑地轉折，月面上才不會透出太陽的輪廓
  float away = 0.12 * log(1.0 + exp((radius - 1.0) / 0.12));
  vec3 glare = uSunColor * vec3(1.0, 0.93, 0.78) * daylight * (0.5 * exp(-away * 3.4) + 0.2 * exp(-away * 0.8))
    * (1.0 - 0.75 * moon);
  for (int i = 0; i < uBeadCount; i++) {
    vec2 offset = vPoint - uBeads[i].xy;
    float near = dot(offset, offset);
    float power = uBeads[i].z;
    glare += uSunColor * closing * power
      * (0.05 / (near + 0.0015 + 0.01 * power) * (0.2 + 0.8 * power) + 0.5 * exp(-sqrt(near) * 2.4) * power);
  }
  light += glare * (1.0 - 0.55 * sun * (1.0 - moon) * (1.0 - closing));
  color = finish(1.0 - exp(-light * 1.25));
}`;

export const LUNAR_FRAGMENT = `${COMMON}
${SURFACE}
// 地球影子中心的位置、本影與半影的半徑，單位是月球半徑
uniform vec2 uShadow;
uniform float uUmbra, uPenumbra, uMoonAngle, uPixels;
// 月面進入本影的比例
uniform float uCoverage;
uniform vec3 uSky, uTint;

void main() {
  float radius = length(vPoint);
  float away = length(vPoint - uShadow);

  // 在半影裡的月面看到的太陽，被地球的邊緣遮住一部分
  float s = clamp((away - uUmbra) / (uPenumbra - uUmbra), 0.0, 1.0);
  float chord = 1.0 - 2.0 * s;
  float direct = (acos(chord) - chord * sqrt(max(1.0 - chord * chord, 0.0))) / 3.1415927;

  // 本影裡只有穿過地球大氣折射進來的光：邊緣的光穿過臭氧層偏青，越往中間越紅越暗
  float depth = clamp((uUmbra - away) / uUmbra, 0.0, 1.0);
  vec3 refracted = mix(vec3(0.6, 0.66, 0.66), vec3(1.0, 0.4, 0.13), smoothstep(0.0, 0.12, depth));
  refracted = mix(refracted, vec3(0.72, 0.15, 0.045), smoothstep(0.1, 0.45, depth));
  refracted = mix(refracted, vec3(0.34, 0.055, 0.025), smoothstep(0.4, 1.0, depth));
  // 實際上暗了上千倍；還有陽光照著時看起來幾乎是黑的，全食時眼睛適應後才看得到紅色
  float adapted = smoothstep(0.35, 1.0, uCoverage);
  refracted *= mix(0.07, 0.95, adapted * adapted) * (1.0 - smoothstep(0.0, 0.25, s));

  float moon = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  float fade = exp(-max(radius - 1.0, 0.0) * 5.0) * 0.12 + exp(-max(radius - 1.0, 0.0) * 1.4) * 0.03;
  float remaining = 1.0 - uCoverage;
  vec3 light = uSky + uTint * fade * (remaining * vec3(1.0, 0.95, 0.86) + (1.0 - remaining) * 0.22 * vec3(1.0, 0.3, 0.12));
  // 影子落在太空中其實看不見，淡淡畫出本影才看得懂月亮往哪裡走
  light += vec3(0.016, 0.006, 0.003) * smoothstep(-0.02, 0.02, uUmbra - away);
  if (moon > 0.0) {
    vec3 albedo = getSurface(rotate(vPoint, uMoonAngle));
    vec3 lit = albedo * uTint * (vec3(1.0, 0.97, 0.92) * direct * mix(1.65, 2.6, adapted) + refracted * 1.9);
    light = mix(light, uSky + 1.0 - exp(-lit * 1.5), moon);
  }
  color = finish(light);
}`;
