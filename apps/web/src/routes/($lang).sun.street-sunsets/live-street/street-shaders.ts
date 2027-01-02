import { SKY_LIGHT } from "@/lib/live-sky/atmosphere-shaders";

import {
  CELL,
  CELL_COUNT,
  CROSSING_EVERY,
  HALF_WIDTH,
  KIND,
  MAX_HEIGHT,
  NEAR,
} from "./street-blocks";

// 街道的座標（公尺）：x 往右、y 沿著街道往夕陽、z 往上；uView 的三欄是畫面的右方、上方與背後
const PROJECT = `
uniform mat3 uView;
uniform vec3 uEye;
uniform vec2 uUnit;
uniform float uFocal;
vec4 project(vec3 place) {
  vec3 seen = transpose(uView) * (place - uEye);
  const float CLOSE = 4.0, FAR = 9000.0;
  return vec4(seen.xy * uFocal * uUnit, (-seen.z * (FAR + CLOSE) - 2.0 * FAR * CLOSE) / (FAR - CLOSE), -seen.z);
}`;

export const BLOCK_VERTEX = `#version 300 es
precision highp float;
${PROJECT}
layout(location = 0) in vec3 aCorner;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 iCenter;
layout(location = 3) in vec3 iSize;
layout(location = 4) in vec3 iColor;
layout(location = 5) in vec2 iKind;
out vec3 vPlace;
// 離方塊左、前、下方的角多遠（公尺）
out vec3 vInside;
flat out vec3 vNormal, vColor, vSize;
flat out vec2 vKind;
void main() {
  vInside = (aCorner + 0.5) * iSize;
  vPlace = iCenter + aCorner * iSize;
  vNormal = aNormal;
  vColor = iColor;
  vSize = iSize;
  vKind = iKind;
  gl_Position = project(vPlace);
}`;

export const BLOCK_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
${SKY_LIGHT}
uniform vec3 uEye;
// 街道座標換成東、北、天頂
uniform mat3 uStreet;
// 兩側建築物的高度，以及太陽那一側要多高才照得進來
uniform sampler2D uHeights, uSunTops;
// 燈亮起來的程度，0 至 1
uniform float uLamp;
in vec3 vPlace, vInside;
flat in vec3 vNormal, vColor, vSize;
flat in vec2 vKind;
out vec4 color;

/** v 在 from 與 to 之間的比例；比一個像素細時變淡，不會閃爍 */
float band(float v, float from, float to) {
  float width = max(fwidth(v), 1e-4);
  float inside = clamp((v - from) / width + 0.5, 0.0, 1.0) * clamp((to - v) / width + 0.5, 0.0, 1.0);
  return inside * min(1.0, (to - from) / width);
}
/** 每隔 period 重複一次、寬 size 的線 */
float stripes(float v, float period, float size) {
  float width = fwidth(v) / period;
  float part = fract(v / period) * period;
  float line = smoothstep(0.0, max(width, 0.01) * period, part) * (1.0 - smoothstep(size, size + max(width, 0.01) * period, part));
  return mix(line, size / period, smoothstep(0.25, 0.8, width));
}

float getHeight(float side, float y) {
  int index = int(floor((y - ${NEAR}.0) / ${CELL}.0));
  if (index >= ${CELL_COUNT}) return 7.0;
  // 身後也有建築物
  if (index < 0) return 24.0;
  // 路口往旁邊看過去，還有後面街道的建築物
  return max(16.0, texelFetch(uHeights, ivec2(index, side > 0.0 ? 1 : 0), 0).r * ${MAX_HEIGHT}.0);
}
/** 由街上的一點往某個方向，能不能越過兩側的建築物看到天空 */
float getOpen(vec3 place, vec3 ray) {
  float side = ray.x < 0.0 ? -1.0 : 1.0;
  float along = max(0.0, ${HALF_WIDTH}.0 - side * place.x) / max(abs(ray.x), 1e-4);
  float top = place.z + along * ray.z;
  float height = getHeight(side, place.y + along * ray.y);
  // 越遠越模糊
  float soft = 1.0 + 0.03 * along;
  return smoothstep(height - soft, height + soft, top);
}
/** 陽光照不照得到街上的一點；每一格要多高已經算好，包含後面的建築物 */
float getSunOpen(vec3 place, vec3 sun) {
  float side = sun.x < 0.0 ? -1.0 : 1.0;
  float along = max(0.0, ${HALF_WIDTH}.0 - side * place.x) / max(abs(sun.x), 1e-4);
  int index = int(floor((place.y + along * sun.y - ${NEAR}.0) / ${CELL}.0));
  if (index >= ${CELL_COUNT}) return 1.0;
  float top = index < 0 ? 24.0 : texelFetch(uSunTops, ivec2(index, 0), 0).r * ${MAX_HEIGHT}.0;
  float soft = 1.0 + 0.01 * along;
  return smoothstep(top - soft, top + soft, place.z + along * sun.z);
}

vec3 getSkyAt(vec3 ray) { return getSky(normalize(uStreet * ray)); }

void main() {
  int kind = int(vKind.x + 0.5);
  float seed = vKind.y;
  vec3 sun = transpose(uStreet) * uSunRay;
  vec3 toward = vPlace - uEye;
  float away = length(toward);
  vec3 ray = toward / away;
  vec3 albedo = vColor;
  // 多像鏡子，以及自己發的光（已是螢幕的亮度）
  float shine = 0.03;
  vec3 glow = vec3(0.0);
  vec3 normal = vNormal;
  float rough = 0.02;

  if (kind == ${KIND.ground}) {
    float x = abs(vPlace.x), y = vPlace.y;
    albedo *= 0.8 + 0.5 * fbm(vPlace.xy * vec2(0.9, 0.12), 3);
    float cell = (y - ${NEAR}.0) / ${CELL}.0;
    float block = mod(cell, ${CROSSING_EVERY}.0) - ${CROSSING_EVERY - 1}.0;
    float isCrossing = step(0.0, block);
    float paint = (band(x, 0.1, 0.22) + band(x, 12.0, 12.12) + stripes(y, 10.0, 4.0) * (band(x, 3.84, 3.98) + band(x, 7.34, 7.48))) * (1.0 - isCrossing);
    float zebra = (band(block, 0.05, 0.25) + band(block, 0.75, 0.95)) * stripes(vPlace.x, 1.1, 0.55) * step(x, 12.5);
    paint = clamp(paint + zebra, 0.0, 1.0);
    albedo = mix(albedo, x < 0.5 ? vec3(0.55, 0.4, 0.05) : vec3(0.55), paint * 0.8);
    float walk = smoothstep(12.5, 12.7, x) * (1.0 - isCrossing);
    albedo = mix(albedo, vec3(0.26, 0.23, 0.21), walk);
    shine = mix(0.3, 0.12, walk);
    rough = 0.0035;
  } else if (kind == ${KIND.building}) {
    bool isSide = abs(vNormal.x) > 0.5;
    float u = isSide ? vInside.y : vInside.x;
    float z = vInside.z;
    if (abs(vNormal.z) < 0.5) {
      float floorAt = z / 3.3, bayWidth = 2.3 + 1.6 * fract(seed * 7.3), bay = u / bayWidth;
      vec2 cell = floor(vec2(bay, floorAt));
      vec2 inside = fract(vec2(bay, floorAt));
      vec2 width = fwidth(vec2(bay, floorAt));
      float tall = seed > 0.75 ? 0.84 : 0.62;
      vec2 from = vec2(seed > 0.75 ? 0.05 : 0.16, 0.26), to = vec2(1.0 - from.x, 0.26 + tall * 0.8);
      vec2 edges = clamp((inside - from) / max(width, 1e-4) + 0.5, 0.0, 1.0) * clamp((to - inside) / max(width, 1e-4) + 0.5, 0.0, 1.0);
      vec2 mean = to - from;
      edges = mix(edges, mean, smoothstep(vec2(0.3), vec2(0.9), width));
      float window = edges.x * edges.y * step(3.3, z) * step(z, vSize.z - 1.2);
      // 每層樓板與汙痕
      albedo *= 0.82 + 0.3 * noise(vec2(u * 0.35 + seed * 90.0, z * 0.1)) - 0.2 * stripes(z, 3.3, 0.35);
      albedo = mix(albedo, vec3(0.05, 0.055, 0.06), window * 0.85);
      shine = mix(0.03, 0.75, window);
      float pick = hash(cell + seed * 311.0);
      float blur = smoothstep(0.35, 1.0, max(width.x, width.y));
      float lit = mix(smoothstep(0.48, 0.46, pick), 0.24, blur) * smoothstep(pick * 0.6, pick * 0.6 + 0.25, uLamp);
      vec3 warm = mix(vec3(1.0, 0.66, 0.34), vec3(0.85, 0.92, 1.0), step(0.7, hash(cell.yx + seed * 57.0)));
      glow = warm * window * lit * (0.18 + 0.9 * pick) * (0.75 + 0.5 * noise(vec2(u, z) * 1.7));
      // 騎樓與店面：每一間的亮度與招牌都不同
      float shopAt = u / 5.2, shopId = hash(vec2(floor(shopAt), seed * 91.0));
      float shop = band(z, 0.4, 3.0) * (1.0 - stripes(u, 5.2, 0.6));
      albedo = mix(albedo, vec3(0.06), band(z, 0.3, 3.2) * 0.75);
      vec3 front = mix(vec3(1.0, 0.72, 0.42), vec3(0.8, 0.95, 1.0), step(0.7, fract(shopId * 13.0)));
      float goods = 0.45 + 0.55 * noise(vec2(u * 2.3, z * 2.1) + seed * 40.0);
      glow += front * shop * goods * (0.05 + 0.95 * uLamp) * (0.15 + 0.6 * shopId);
      float board = band(z, 3.3, 4.2) * (1.0 - stripes(u, 5.2, 0.25));
      vec3 tint = 0.5 + 0.5 * cos(6.28 * (shopId * 0.45 + vec3(0.0, 0.28, 0.55)));
      vec3 face = mix(vec3(dot(tint, vec3(0.33))), tint, 0.75);
      float words = band(z, 3.5, 4.0) * step(0.35, fract(shopAt)) * step(fract(shopAt), 0.8) * step(0.4, hash(vec2(floor(u * 4.0), seed)));
      face = mix(face, vec3(1.0), 0.8 * words);
      albedo = mix(albedo, face * 0.3, board);
      glow += face * board * (0.02 + 0.5 * uLamp);
    }
  } else if (kind == ${KIND.sign}) {
    // 一格一格的字，只有橫豎筆畫，看不出內容
    float part = vInside.z / (vSize.x * 0.95);
    vec2 glyph = (vec2(vInside.x / vSize.x, fract(part)) - 0.18) / 0.64;
    float ink = 0.0;
    for (float line = 0.0; line < 3.0; line++) {
      vec4 pick = fract(vec4(0.31, 0.57, 0.73, 0.91) * (floor(part) * 7.0 + line * 3.1 + seed * 190.0) + 0.17);
      vec2 near = abs(glyph - (line + 0.5) / 3.0);
      ink = max(ink, step(near.y, 0.07) * step(pick.x * 0.35, glyph.x) * step(glyph.x, 1.0 - pick.y * 0.35));
      ink = max(ink, step(near.x, 0.07) * step(pick.z * 0.5, glyph.y) * step(glyph.y, 1.0 - pick.w * 0.3) * step(0.25, pick.y));
    }
    ink = mix(ink, 0.25, smoothstep(0.04, 0.2, fwidth(part)));
    vec3 sheet = seed > 0.5 ? vec3(1.0, 0.97, 0.92) : vColor;
    vec3 letter = seed > 0.5 ? vColor : vec3(1.0, 0.97, 0.9);
    albedo = mix(sheet, letter, ink) * 0.6;
    if (abs(vNormal.y) > 0.5) glow = mix(sheet, letter, ink) * (0.03 + 0.85 * uLamp);
  } else if (kind == ${KIND.tree}) {
    // 方塊裡的樹冠：視線離中心多近，邊緣依樹葉的亂數缺角
    vec3 half3 = vSize * 0.5;
    vec3 from = (vInside - half3) / half3, along = normalize(ray / half3);
    float nearest = -dot(from, along);
    vec3 closest = from + along * nearest;
    float reach = length(closest);
    vec2 leaf = vec2(closest.x + 0.6 * closest.y, closest.z) * vSize.x + seed * 50.0;
    float edge = 0.70 + 0.50 * (fbm(leaf * 1.1, 3) - 0.45) + 0.30 * (fbm(leaf * 5.0, 3) - 0.45);
    if (reach > edge) discard;
    vec3 hit = closest - along * sqrt(max(0.0, 0.8 - reach * reach));
    vec3 tangle = vec3(noise(leaf * 5.0), noise(leaf * 5.0 + 7.0), noise(leaf * 5.0 + 3.0)) - 0.5;
    normal = normalize(hit + 1.3 * tangle);
    albedo *= 0.45 + 1.1 * noise(leaf * 7.0);
    // 陽光由背後穿過邊緣較薄的葉子
    vec3 trunk = vPlace - vInside + half3;
    float thin = smoothstep(edge - 0.30, edge, reach) * (0.35 + 0.65 * noise(leaf * 6.0 + 5.0));
    glow = vec3(0.13, 0.10, 0.025) * thin * getSunOpen(trunk, sun) * smoothstep(-0.006, 0.02, uSunRay.z);
  } else if (kind == ${KIND.car}) {
    bool isCabin = vSize.z < 0.7;
    albedo = isCabin && vNormal.z < 0.5 ? vec3(0.03) : vColor;
    shine = isCabin ? 0.5 : 0.25;
  }

  // 天空照亮的部分：街道越窄、越低，看得到的天空越少
  float room = mix(0.4, 1.0, clamp(vPlace.z / 36.0, 0.0, 1.0));
  vec3 around = 0.5 * (getSkyAt(normalize(normal + vec3(0.0, 0.0, 0.7))) + getSkyAt(vec3(0.0, 0.0, 1.0)));
  vec3 light = albedo * around * room;
  vec3 pass = getPass(0.00001, uSunRay.z) * smoothstep(-0.006, 0.004, uSunRay.z) * uGain;
  float isLit = getSunOpen(vPlace + normal * 0.05, sun);
  light += albedo * pass * max(dot(normal, sun), 0.0) / PI * isLit;

  // 反射：越平行於表面越像鏡子
  float facing = max(dot(-ray, normal), 0.0);
  float mirror = shine * (0.06 + 0.94 * pow(1.0 - facing, 4.0));
  vec3 bounced = reflect(ray, normal);
  if (kind == ${KIND.ground}) bounced = normalize(bounced + vec3(0.0, 0.0, 0.03 + 0.05 * noise(vPlace.xy * vec2(1.4, 0.2))));
  float open = getOpen(vPlace + normal * 0.05, bounced);
  light = mix(light, mix(around * 0.12, getSkyAt(bounced), open), mirror);
  vec3 middle = normalize(sun - ray);
  float off = 1.0 - pow(max(dot(middle, normal), 0.0), 2.0);
  vec3 spark = pass * isLit * mirror * exp(-off / (2.0 * rough)) / (2.0 * PI * rough) / (4.0 * max(facing, 0.04));
  light += spark * 3.0 / (3.0 + max(spark.r, max(spark.g, spark.b)));

  // 遠處隔著一層發亮的空氣
  vec3 level = getSkyAt(normalize(vec3(ray.xy, 0.012)));
  float haze = 1.0 - exp(-away / 2300.0);
  light = mix(light, level, haze);
  // 路燈照亮路面與低樓層
  light += albedo * vec3(1.0, 0.72, 0.42) * uLamp * 0.5 * exp(-max(vPlace.z, 0.0) / 7.0) * (1.0 - haze);
  light += glow * (1.0 - 0.6 * haze);
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  color = vec4(getTone(light) + grain, 1.0);
}`;

export const BACKDROP_FRAGMENT = `#version 300 es
precision highp float;
${SKY_LIGHT}
// 三欄是畫面右方、上方與背後（東、北、天頂）
uniform mat3 uAxes;
uniform vec2 uUnit;
uniform float uFocal;
in vec2 vPosition;
out vec4 color;
void main() {
  vec3 ray = normalize(uAxes * vec3(vPosition / uUnit, -uFocal));
  float cover = 0.0;
  vec3 light = getOpenSky(ray, cover);
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  color = vec4(getTone(light) + grain, 1.0);
}`;

/** 陽光太強，在鏡頭裡散開，蓋過旁邊的建築物；uSeen 是太陽露出來的比例 */
export const FLARE_FRAGMENT = `#version 300 es
precision highp float;
${SKY_LIGHT}
uniform mat3 uAxes;
uniform vec2 uUnit;
uniform float uFocal, uSeen;
in vec2 vPosition;
out vec4 color;
void main() {
  vec3 ray = normalize(uAxes * vec3(vPosition / uUnit, -uFocal));
  float away = acos(clamp(dot(ray, uSunRay), -1.0, 1.0)) / uRadius;
  vec3 pass = getPass(0.00002, max(uSunRay.z, 0.0));
  pass /= max(pass.r, 1e-4);
  float halo = 0.55 / (1.0 + pow(away / 3.0, 2.0)) + 0.22 * exp(-away / 14.0);
  color = vec4(clamp(pow(pass, vec3(0.6)) * halo * uSeen, 0.0, 1.0), 1.0);
}`;

export const GLOW_VERTEX = `#version 300 es
precision highp float;
${PROJECT}
uniform float uRatio;
layout(location = 0) in vec3 aPlace;
layout(location = 1) in vec3 aColor;
layout(location = 2) in float aSize;
out vec3 vColor;
void main() {
  gl_Position = project(aPlace);
  float size = aSize * uFocal * uRatio / gl_Position.w * 5.0;
  gl_PointSize = clamp(size, 3.0 * uRatio, 70.0 * uRatio);
  vColor = aColor * exp(-gl_Position.w / 1400.0);
}`;

export const GLOW_FRAGMENT = `#version 300 es
precision highp float;
uniform float uLamp;
in vec3 vColor;
out vec4 color;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0;
  float core = smoothstep(0.34, 0.16, away) + 0.45 * pow(max(0.0, 1.0 - away), 2.0);
  color = vec4(clamp(mix(vColor, vec3(1.0), 0.5 * smoothstep(0.3, 0.1, away)) * core * (0.3 + 0.7 * uLamp), 0.0, 1.0), 1.0);
}`;
