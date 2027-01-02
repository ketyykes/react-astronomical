/** 恆星：真實的大小與顏色，邊緣較暗；表面的斑駁與周圍的光暈是示意 */
export const STAR_VERTEX = `#version 300 es
uniform vec2 uUnit;
out vec2 vSpot;
void main() {
  vec2 position = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  gl_Position = vec4(position, 0.0, 1.0);
  // 離畫面中央的位置，單位是 CSS 像素
  vSpot = position / uUnit;
}`;

export const NOISE = `
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 cell = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  vec4 near = vec4(hash(cell), hash(cell + o.yxx), hash(cell + o.xyx), hash(cell + o.yyx));
  vec4 far = vec4(hash(cell + o.xxy), hash(cell + o.yxy), hash(cell + o.xyy), hash(cell + o.yyy));
  vec4 depth = mix(near, far, f.z);
  vec2 row = mix(depth.xz, depth.yw, f.x);
  return mix(row.x, row.y, f.y);
}`;

export const STAR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
// 三欄是畫面右方、上方與背後（右方、前方、上方為座標軸）
uniform mat3 uAxes;
uniform vec3 uSun, uColor;
// 恆星的半徑（弧度）與焦距
uniform float uRadius, uFocal, uLevel;
out vec4 color;
${NOISE}

void main() {
  vec3 ray = normalize(uAxes * vec3(vSpot, -uFocal));
  float along = dot(ray, uSun);
  float away = atan(length(cross(ray, uSun)), along);
  float pixel = 1.0 / uFocal;
  float radius = max(uRadius, 0.9 * pixel);
  float ratio = away / radius;
  float cover = 1.0 - smoothstep(1.0 - 1.2 * pixel / radius, 1.0 + 0.6 * pixel / radius, ratio);
  vec3 light = vec3(0.0);
  if (cover > 0.0) {
    float height = sqrt(max(0.0, 1.0 - ratio * ratio));
    // 邊緣看到的是較淺、較冷的一層
    float dim = 1.12 - 0.62 * (1.0 - height);
    vec3 side = normalize(cross(uSun, vec3(0.0, 0.0, 1.0)));
    vec3 rise = cross(side, uSun);
    vec3 surface = vec3(dot(ray, side), dot(ray, rise), 0.0) / radius + vec3(0.0, 0.0, height);
    float clear = smoothstep(14.0, 60.0, radius * uFocal);
    float grain = noise(surface * 46.0) * 0.6 + noise(surface * 105.0) * 0.4 - 0.5;
    float blotch = noise(surface * 5.0 + 3.0) * 0.6 + noise(surface * 12.0) * 0.4 - 0.5;
    dim *= 1.0 + clear * (0.42 * grain * height + 0.30 * blotch);
    // 看起來很小時，中央亮到接近白色
    light = mix(uColor, vec3(1.0), 0.55 * height * height) * mix(1.0, dim, clear);
  }
  float off = max(0.0, away - radius) * uFocal;
  // 比一個點還小的恆星，光暈也縮小，才不會看起來比太陽大
  float size = clamp(uRadius * uFocal / 0.9, 0.0, 1.0);
  float reach = clamp(radius * uFocal * 0.35, mix(0.7, 4.0, size), 28.0);
  // 大的恆星光暈集中在邊緣，天空才不會整片變灰
  float wide = 1.0 / (1.0 + radius * uFocal / 30.0);
  float glow = 0.60 * exp(-off / reach) + (0.05 + 0.17 * wide) * exp(-off / (reach * 4.0)) + 0.06 * wide * wide * exp(-off / (reach * 13.0));
  glow *= mix(0.3, 1.0, size);
  // 恆星本身保留顏色，不過曝成一片白
  vec3 halo = pow(1.0 - exp(-uColor * glow * 1.9), vec3(1.0 / 2.2));
  color = vec4(mix(halo, pow(min(light, 1.0), vec3(1.0 / 2.2)), cover) * uLevel, cover);
}`;

export const GROUND_VERTEX = `#version 300 es
layout(location = 0) in vec3 aSpot;
layout(location = 1) in vec3 aNormal;
uniform mat3 uAxes, uShadowAxes;
uniform vec2 uUnit;
uniform vec3 uEye;
uniform float uFocal, uReach;
out vec3 vSpot, vNormal, vShadow;
void main() {
  vec3 seen = (aSpot - uEye) * uAxes;
  float depth = -seen.z;
  // 由 0.3 公尺到 40 公里
  gl_Position = vec4(seen.xy * uFocal * uUnit, depth - 0.6, depth);
  vSpot = aSpot;
  vNormal = aNormal;
  vShadow = aSpot * uShadowAxes / uReach;
}`;

export const SHADOW_VERTEX = `#version 300 es
layout(location = 0) in vec3 aSpot;
uniform mat3 uShadowAxes;
uniform float uReach;
void main() {
  vec3 at = aSpot * uShadowAxes / uReach;
  gl_Position = vec4(at.xy, -at.z, 1.0);
}`;

export const SHADOW_FRAGMENT = `#version 300 es
precision mediump float;
void main() {}`;

/** 太陽照得到多少；需要 NOISE、vShadow、uShadow 與 uRadius */
export const SHADE = `
float getShade() {
  if (max(abs(vShadow.x), abs(vShadow.y)) > 0.98) return 1.0;
  // 恆星看起來愈大，影子的邊緣愈模糊
  float blur = clamp(uRadius * 0.10, 0.0006, 0.02);
  float sum = 0.0;
  for (int i = 0; i < 12; i++) {
    float angle = float(i) * 2.399963 + hash(vec3(gl_FragCoord.xy, 1.0)) * 6.2832;
    vec2 off = vec2(cos(angle), sin(angle)) * sqrt((float(i) + 0.5) / 12.0) * blur;
    sum += texture(uShadow, vec3(vShadow.xy + off, -vShadow.z) * 0.5 + 0.5 - vec3(0.0, 0.0, 0.0006 + blur * 0.25));
  }
  return sum / 12.0;
}`;

export const GROUND_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vSpot, vNormal, vShadow;
uniform vec3 uEye, uSun, uColor;
// 岩石最暗與最亮的顏色、天空照在地面上的光，以及遠處融進的天空顏色
uniform vec3 uDark, uLight, uAmbient, uHorizon;
uniform sampler2DShadow uShadow;
// 恆星的半徑（弧度）、曝光、畫面整體的亮度，以及每公尺有多少霧
uniform float uRadius, uExposure, uLevel, uHaze;
// 0 熔岩、1 岩石、2 冰
uniform int uKind;
out vec4 color;
${NOISE}

/** 各種大小的細小起伏；比畫面的點還小時逐漸消失 */
float getGrain(vec3 p, float pixel) {
  float sum = 0.0;
  sum += (noise(p * 1.7) - 0.5) * 0.30;
  sum += (noise(p * 6.3) - 0.5) * 0.13 * (1.0 - smoothstep(0.03, 0.12, pixel));
  sum += (noise(p * 21.0) - 0.5) * 0.05 * (1.0 - smoothstep(0.01, 0.04, pixel));
  sum += (noise(p * 71.0) - 0.5) * 0.018 * (1.0 - smoothstep(0.003, 0.012, pixel));
  return sum;
}

/** 裂縫：雜訊通過中間值的地方 */
float getCrack(vec2 p, float width) {
  float bend = noise(vec3(p * 1.9, 4.0)) * 0.9;
  float value = noise(vec3(p + bend, 1.0)) * 0.72 + noise(vec3(p * 2.7 + bend, 6.0)) * 0.28;
  return 1.0 - smoothstep(0.0, width, abs(value - 0.5));
}

${SHADE}

void main() {
  vec3 normal = normalize(vNormal);
  vec3 toward = normalize(uEye - vSpot);
  float away = distance(vSpot, uEye);
  float pixel = max(length(dFdx(vSpot)), length(dFdy(vSpot)));
  float reach = max(0.004, pixel * 0.7);
  float grain = getGrain(vSpot, pixel);
  vec3 slope = vec3(
    getGrain(vSpot + vec3(reach, 0.0, 0.0), pixel),
    getGrain(vSpot + vec3(0.0, reach, 0.0), pixel),
    getGrain(vSpot + vec3(0.0, 0.0, reach), pixel)) - grain;
  float bump = uKind == 2 ? 0.3 : 0.55;
  vec3 rough = normalize(normal - slope / reach * bump * (1.0 - smoothstep(0.1, 1.2, pixel)));
  float broad = noise(vSpot * 0.16) * 0.5 + noise(vSpot * 0.03) * 0.5;
  vec3 albedo;
  float gloss = 0.0;
  vec3 emit = vec3(0.0);
  if (uKind == 0) {
    albedo = mix(vec3(0.050, 0.044, 0.042), vec3(0.12, 0.10, 0.09), broad + grain);
    float fade = 1.0 - smoothstep(0.05, 0.6, pixel);
    float crack = max(getCrack(vSpot.xy * 0.10, 0.032) * (1.0 - smoothstep(0.3, 4.0, pixel)), 0.5 * getCrack(vSpot.xy * 0.55 + 7.0, 0.05) * fade);
    float pool = smoothstep(0.68, 0.76, noise(vec3(vSpot.xy * 0.017, 2.0)) * 0.85 + 0.15 * noise(vec3(vSpot.xy * 0.13, 5.0)));
    float flat_ = smoothstep(0.86, 0.97, normal.z);
    float heat = max(crack * crack, pool * (0.55 + 0.45 * noise(vec3(vSpot.xy * 0.5, 3.0)))) * flat_;
    emit = mix(vec3(0.75, 0.07, 0.01), vec3(1.0, 0.50, 0.10), heat * heat) * heat * 1.5;
    // 遠處的細節混在一起
    emit = mix(emit, vec3(0.035, 0.005, 0.001) * flat_, smoothstep(150.0, 2500.0, away));
  } else if (uKind == 2) {
    albedo = mix(vec3(0.50, 0.60, 0.70), vec3(0.84, 0.88, 0.92), smoothstep(0.3, 0.7, broad + grain * 0.6));
    float crack = getCrack(vSpot.xy * 0.085, 0.022) * (1.0 - smoothstep(0.5, 4.0, pixel));
    albedo = mix(albedo, vec3(0.34, 0.30, 0.28), crack * 0.7);
    gloss = 0.55 * (1.0 - crack);
  } else {
    albedo = mix(uDark, uLight, clamp(broad + grain * 1.5, 0.0, 1.0));
  }
  float shade = getShade();
  float lit = max(0.0, dot(rough, uSun)) * smoothstep(-0.05, 0.12, dot(normal, uSun)) * shade;
  vec3 halfway = normalize(uSun + toward);
  float shine = pow(max(0.0, dot(rough, halfway)), 90.0) * gloss * shade;
  // 沒有大氣散射，陰影裡只有旁邊地面反射的光
  vec3 bounce = uColor * (0.030 + 0.045 * max(0.0, -dot(normal.xy, uSun.xy)) );
  vec3 light = albedo * (uColor * lit * 2.6 + bounce + uAmbient) + uColor * shine * 1.6 + emit;
  vec3 seen = pow(1.0 - exp(-light * uExposure * 1.7), vec3(1.0 / 2.2));
  color = vec4(mix(uHorizon, seen, exp(-away * uHaze)) * uLevel, 1.0);
}`;
