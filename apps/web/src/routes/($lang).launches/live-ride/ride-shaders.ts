import { SKY_LIGHT } from "@/lib/live-sky/atmosphere-shaders";

import { GROUND_MAPS } from "./ride-places";

/** 每張地面圖由中心到邊緣幾公里，寫成著色器的小數 */
const [PAD_REACH, VALLEY_REACH, COAST_REACH, FAR_REACH] = GROUND_MAPS.map(({ reach }) =>
  reach.toFixed(1),
);

/** 白天的曝光與白平衡：陽光照到的白色看起來要是白的 */
const DAYLIGHT = `
vec3 getDayTone(vec3 light) {
  return getTone(light * vec3(0.99, 1.11, 0.96) * 8.5);
}`;

/** 座標軸是飛行方向、左側、上方，原點是火箭正下方的地面，單位公里 */
const PLACE = `
// 鏡頭的三個軸；uEye 是鏡頭的位置，uSun 是太陽的方向
uniform mat3 uAxes;
uniform vec3 uEye, uSun;
uniform vec2 uUnit;
uniform float uFocal;
const float EARTH = 6360.0;

/** 視線碰到地面的距離（公里）；碰不到時為負。高度先乘開，離地很近時才準 */
float getGroundDistance(vec3 ray, float height) {
  float along = (EARTH + height) * ray.z;
  float inside = along * along - height * (2.0 * EARTH + height);
  if (along >= 0.0 || inside < 0.0) return -1.0;
  return height * (2.0 * EARTH + height) / (sqrt(inside) - along);
}`;

/** 地球、大氣與太空。地面的顏色取自衛星影像，空氣依大氣散射計算 */
export const BACKDROP_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPosition;
out vec4 color;
${SKY_LIGHT}
${DAYLIGHT}
${PLACE}
// 火箭飛過的弧度與飛行方位的正弦、餘弦
uniform vec2 uArc, uHeading;
uniform sampler2D uPad, uValley, uCoast, uFar;
// 火箭底部離地面多高（公里）
uniform float uRocket;
const float STEPS = 22.0;

/** 在某個比例尺的圖上取樣；x 是東、y 是北（公里） */
vec3 readMap(sampler2D map, vec2 place, float reach) {
  return pow(texture(map, vec2(0.5 + 0.5 * place.x / reach, 0.5 - 0.5 * place.y / reach)).rgb, vec3(2.2));
}

/** 地面某一點離發射台往東、往北幾公里 */
vec2 getMapPlace(vec3 spot) {
  vec3 q = vec3(spot.xy, spot.z + EARTH) / EARTH;
  vec3 from = vec3(q.x * uArc.y + q.z * uArc.x, q.y, q.z * uArc.y - q.x * uArc.x);
  float flat_ = length(from.xy);
  float far = flat_ < 1e-4 ? 1.0 : atan(flat_, from.z) / flat_;
  vec2 turned = from.xy * far * 6371.0;
  return vec2(turned.x * uHeading.x - turned.y * uHeading.y, turned.x * uHeading.y + turned.y * uHeading.x);
}

vec3 getGround(vec3 spot, float away, out float water) {
  vec2 place = getMapPlace(spot);
  float far = length(place);
  vec3 wide = readMap(uFar, place, ${FAR_REACH});
  vec3 near = readMap(uCoast, place, ${COAST_REACH});
  vec3 ground = mix(near, wide, smoothstep(330.0, 390.0, max(abs(place.x), abs(place.y))));
  water = smoothstep(0.02, -0.005, ground.r - ground.b * 0.8) * smoothstep(0.12, 0.05, ground.g);
  // 剛起飛時用晴天的近照，飛高之後換成當天的雲
  float close = smoothstep(88.0, 60.0, far) * smoothstep(40.0, 14.0, uEye.z);
  if (close > 0.0) {
    vec3 valley = readMap(uValley, place, ${VALLEY_REACH});
    vec3 pad = mix(valley, readMap(uPad, place, ${PAD_REACH}), smoothstep(14.5, 11.0, far));
    // 影像裡沒有拍到的外海是黑的
    float sea = smoothstep(0.05, 0.02, pad.r);
    water = mix(water, sea, close);
    pad = mix(pad * 0.9, max(pad * 0.9, vec3(0.008, 0.026, 0.045)), sea);
    // 影像一個像素 30 公尺；離地面近時補上一叢叢的灌木
    float blur = away * uPixel / max(0.03, uEye.z / max(away, 1e-3));
    float bush = 0.0;
    for (float size = 0.028; size > 0.0015; size *= 0.42) {
      float spot_ = smoothstep(0.50, 0.78, fbm(place / size + size * 9100.0, 3));
      bush = max(bush, mix(spot_, 0.3, smoothstep(0.1, 0.9, blur / size)));
    }
    float soil = fbm(place / 0.35, 5);
    float shown = (1.0 - sea) * smoothstep(3.0, 0.6, uEye.z);
    pad *= mix(1.0, 0.62 + 0.76 * soil, shown);
    pad = mix(pad, pad * vec3(0.42, 0.47, 0.38), bush * shown * 0.8);
    // 發射台四周的水泥地與往北的路
    vec2 yard = abs(place - vec2(0.0, 0.02)) - vec2(0.075, 0.095);
    float paved = smoothstep(0.004, -0.004, max(yard.x, yard.y));
    float road = smoothstep(0.007, 0.005, abs(place.x - 0.03 - 0.05 * sin(place.y * 3.0))) * step(0.1, place.y);
    pad = mix(pad, vec3(0.30, 0.285, 0.265) * (0.75 + 0.5 * soil), max(paved, road * 0.8) * step(uEye.z, 3.0));
    // 火箭的影子落在地上
    vec2 slide = -uSun.xy / uSun.z;
    float foot = clamp(dot(spot.xy, slide) / dot(slide, slide), uRocket, uRocket + 0.07);
    pad *= 1.0 - 0.72 * smoothstep(0.0030, 0.0016, length(spot.xy - slide * foot)) * step(uRocket, 1.0);
    ground = mix(ground, pad, close);
  }
  return ground;
}

void main() {
  vec3 ray = normalize(uAxes * vec3(vPosition / uUnit, -uFocal));
  float height = uEye.z;
  float hit = getGroundDistance(ray, height);
  // 大氣的計算用千公里
  float r = GROUND + height / 1000.0;
  float mu = ray.z;
  float from = 0.0, to;
  vec3 light = vec3(0.0), through = vec3(1.0);
  bool hasAir = true;
  if (r > TOP) {
    from = getDistance(r, mu, TOP, true);
    hasAir = mu < 0.0 && from > 0.0;
  }
  if (hasAir) {
    to = hit > 0.0 ? hit / 1000.0 : getDistance(r, mu, TOP, false);
    float cosine = dot(ray, uSun);
    float rayleighPhase = 3.0 / (16.0 * PI) * (1.0 + cosine * cosine);
    const float G = 0.8;
    float miePhase = 3.0 / (8.0 * PI) * (1.0 - G * G) * (1.0 + cosine * cosine)
                   / ((2.0 + G * G) * pow(1.0 + G * G - 2.0 * G * cosine, 1.5));
    float before = 0.0;
    // 每個像素錯開一點，才看不出一層一層的
    float shift = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
    for (float i = 0.0; i < STEPS; i++) {
      float next = (i + 1.0) / STEPS;
      // 在大氣裡時近處分得細，由太空往下看時靠近地面的那一端分得細
      if (height < 40.0) next = next * next;
      else if (hit > 0.0) next = 1.0 - (1.0 - next) * (1.0 - next);
      float size = (next - before) * (to - from);
      float t = from + mix(before, next, 0.25 + 0.5 * shift) * (to - from);
      before = next;
      vec3 at = vec3(0.0, 0.0, r) + ray * t;
      float radius = length(at);
      vec3 rayleigh, mie, extinction;
      getMedium(max(0.0, radius - GROUND), rayleigh, mie, extinction);
      vec3 pass = exp(-extinction * size);
      vec2 table = getTableUv(radius - GROUND, dot(at, uSun) / radius);
      vec3 direct = texture(uTransmittance, table).rgb;
      vec3 many = texture(uScattering, table).rgb;
      vec3 source = (rayleigh * rayleighPhase + mie * miePhase) * direct + (rayleigh + mie) * many;
      light += through * source * (1.0 - pass) / max(extinction, 1e-6);
      through *= pass;
    }
  }
  if (hit > 0.0) {
    vec3 spot = uEye + ray * hit;
    float water;
    vec3 ground = getGround(spot, hit, water);
    vec3 up = normalize(vec3(spot.xy, spot.z + EARTH));
    float facing = max(0.0, dot(up, uSun));
    vec3 sun = getPass(0.0, facing) * facing;
    vec3 ambient = texture(uScattering, getTableUv(0.0, facing)).rgb * 2.4;
    light += through * ground * (sun + ambient) / PI * 1.25;
    // 海面反射的陽光
    float glint = pow(max(0.0, dot(reflect(ray, up), uSun)), 90.0);
    light += through * sun * glint * 0.10 * water;
  }
  color = vec4(getDayTone(light), 1.0);
}`;

/** 火箭的各部分；位置的單位是公尺，以火箭底部為原點 */
export const PART_VERTEX = `#version 300 es
layout(location = 0) in vec3 aPlace;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in float aPaint;
uniform mat3 uAxes, uTurn;
uniform vec3 uMove, uCamera;
uniform vec2 uUnit;
uniform float uFocal;
out vec3 vPlace, vNormal, vSpot;
flat out float vPaint;
void main() {
  vPlace = aPlace;
  vec3 at = uTurn * aPlace + uMove;
  vSpot = at;
  vNormal = uTurn * aNormal;
  vPaint = aPaint;
  vec3 seen = (at - uCamera) * uAxes;
  gl_Position = vec4(seen.xy * uFocal * uUnit, -seen.z - 1.0, -seen.z);
}`;

export const PART_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vPlace, vNormal, vSpot;
flat in float vPaint;
out vec4 color;
${SKY_LIGHT}
${DAYLIGHT}
uniform vec3 uCamera, uSun;
// 高度（公里）、引擎的火光
uniform float uHeight, uFire;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 toward = normalize(uCamera - vSpot);
  if (dot(normal, toward) < 0.0) normal = -normal;
  vec3 base = vec3(0.80, 0.80, 0.79);
  float shine = 0.15, rough = 26.0;
  int paint = int(vPaint + 0.5);
  if (paint == 0) {
    // 接縫與燃料加注後留下的痕跡
    float seam = smoothstep(0.05, 0.0, abs(fract(vPlace.z / 4.6) - 0.5) * 4.6);
    base *= 1.0 - 0.22 * seam - 0.10 * fbm(vec2(atan(vPlace.y, vPlace.x) * 3.0, vPlace.z * 0.22), 4);
  } else if (paint == 1) base = vec3(0.035, 0.035, 0.04);
  else if (paint == 2) { base = vec3(0.36, 0.37, 0.39); shine = 0.3; }
  else if (paint == 3) { base = vec3(0.10, 0.095, 0.09); shine = 0.5; rough = 14.0; }
  else if (paint == 4) {
    // 皺皺的金色隔熱膜
    vec2 crease = vec2(atan(vPlace.y, vPlace.x) * 5.0, vPlace.z * 4.0);
    normal = normalize(normal + 0.5 * (vec3(noise(crease), noise(crease + 7.0), noise(crease + 13.0)) - 0.5));
    base = vec3(0.72, 0.43, 0.10); shine = 1.2; rough = 20.0;
  } else if (paint == 5) {
    vec2 cell = abs(fract(vec2(atan(vPlace.y, vPlace.x) * 9.0, vPlace.z * 5.0)) - 0.5);
    base = mix(vec3(0.015, 0.025, 0.09), vec3(0.30), step(0.46, max(cell.x, cell.y)));
    shine = 0.9; rough = 60.0;
  } else if (paint == 6) base = vec3(0.40, 0.39, 0.37) * (0.85 + 0.3 * fbm(vPlace.xy * 0.3, 3));
  else if (paint == 7) base = vec3(0.30, 0.29, 0.27);

  float height = uHeight / 1000.0;
  vec3 sun = getPass(min(height, 0.0999), uSun.z);
  vec3 sky = texture(uScattering, getTableUv(min(height, 0.0999), uSun.z)).rgb * 7.0;
  // 腳下的雲與海反射上來的光
  vec3 earth = vec3(0.30, 0.32, 0.36) * uSun.z * mix(1.0, 0.72, smoothstep(50.0, 700.0, uHeight));
  float facing = max(0.0, dot(normal, uSun));
  vec3 light = base / PI * (sun * facing + sky * (0.5 + 0.5 * normal.z) + earth * (0.5 - 0.5 * normal.z));
  vec3 mid = normalize(toward + uSun);
  light += sun * shine * pow(max(0.0, dot(normal, mid)), rough) * step(0.0, dot(normal, uSun)) * 0.35;
  float edge = pow(1.0 - max(0.0, dot(normal, toward)), 4.0);
  light += (earth * (0.5 - 0.5 * normal.z) + sky * 0.3) * edge * 0.12 * (1.0 + shine);
  // 引擎燒得發紅，也照亮附近
  if (paint == 3) light += uFire * vec3(1.0, 0.22, 0.04) * 0.045 * smoothstep(45.5, 42.6, vPlace.z);
  else if (vPlace.z < 9.0) light += uFire * base * vec3(1.0, 0.55, 0.22) * 0.10 * smoothstep(9.0, 0.0, vPlace.z);
  color = vec4(getDayTone(light), 1.0);
}`;

/** 引擎噴出的火焰：沿著軸往後是 s，離軸多遠是 d。空氣越稀薄散得越開，也越暗 */
export const FLAME_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPosition;
out vec4 color;
uniform mat3 uAxes;
uniform vec3 uCamera;
uniform vec2 uUnit;
uniform float uFocal, uSeconds;
// 噴嘴的位置與噴出的方向
uniform vec3 uNozzle, uBack;
// 噴嘴的半徑、散開的斜率、長度、亮度
uniform vec4 uFlame;
// 1 是第一節的橘黃色火焰，0 是第二節在太空中幾乎透明的火焰
uniform float uThick;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x),
             mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec3 ray = normalize(uAxes * vec3(vPosition / uUnit, -uFocal));
  // 視線和火焰的軸最接近的地方
  vec3 gap = uNozzle - uCamera;
  float b = dot(ray, uBack), c = dot(gap, ray), e = dot(gap, uBack);
  float slant = max(1e-3, 1.0 - b * b);
  float s = (b * c - e) / slant;
  vec3 side = normalize(cross(ray, uBack));
  float d = dot(gap, side);
  vec3 light = vec3(0.0);
  float away = max(s, 0.0);
  float wide = uFlame.x + uFlame.y * away;
  if (s > -uFlame.x * 0.4) {
    float flow = noise(vec2(away * 0.16 - uSeconds * 22.0, d / wide * 1.6 + 3.0));
    float fine = noise(vec2(away * 0.6 - uSeconds * 30.0, d / wide * 4.0));
    float x = d / (wide * (0.80 + 0.34 * flow));
    float fade = exp(-away / uFlame.z) * smoothstep(-uFlame.x * 0.4, 0.3, s);
    // 離噴嘴越遠越稀薄
    float body = exp(-x * x * 2.0) * sqrt(uFlame.x / wide) * fade;
    float heat = body * exp(-away / uFlame.z * 0.9);
    vec3 hot = mix(vec3(1.0, 0.30, 0.05), vec3(1.0, 0.84, 0.52), smoothstep(0.12, 0.75, heat));
    vec3 thin = mix(vec3(0.42, 0.52, 0.95), vec3(0.95, 0.80, 0.72), exp(-away / uFlame.x / 2.5));
    light = mix(thin, hot, uThick) * body * (0.66 + 0.5 * flow + 0.3 * fine) * uFlame.w;
    // 外圈被陽光照亮的廢氣
    float shell = exp(-pow(abs(d) / wide - 0.95, 2.0) * 20.0) * sqrt(uFlame.x / wide);
    light += vec3(0.72, 0.80, 0.95) * shell * fade * uFlame.w * 0.07 * (1.0 - uThick);
  }
  // 鏡頭裡的光暈
  float near = length(vec2(d, min(s, 0.0) + max(0.0, s - uFlame.z * 0.3)));
  light += mix(vec3(0.6, 0.65, 1.0), vec3(1.0, 0.55, 0.2), uThick) * uFlame.w * 0.05 * exp(-near / (uFlame.x * 7.0));
  light = 1.0 - exp(-light);
  color = vec4(light, 1.0);
}`;

/** 一團團的煙與廢氣，永遠面向鏡頭 */
export const SMOKE_VERTEX = `#version 300 es
layout(location = 0) in vec4 aPuff;
layout(location = 1) in vec3 aLook;
uniform mat3 uAxes;
uniform vec3 uCamera;
uniform vec2 uUnit;
uniform float uFocal;
out vec2 vSpot;
flat out vec3 vLook;
void main() {
  vSpot = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vLook = aLook;
  vec3 seen = (aPuff.xyz - uCamera) * uAxes;
  seen.xy += vSpot * aPuff.w;
  gl_Position = vec4(seen.xy * uFocal * uUnit, -seen.z - 1.0, -seen.z);
}`;

export const SMOKE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
// 濃度、花紋的種子、被火光照亮多少
flat in vec3 vLook;
out vec4 color;
${SKY_LIGHT}
${DAYLIGHT}
uniform mat3 uAxes;
uniform vec3 uSun;
void main() {
  float away = length(vSpot);
  if (away > 1.0) discard;
  vec2 p = vSpot * 1.7 + vLook.y * 17.0;
  float shape = fbm(p, 4);
  float alpha = smoothstep(1.0, 0.25, away + (0.5 - shape) * 1.1) * vLook.x;
  // 當成一顆球打光，再用花紋弄皺
  float up = fbm(p + 0.25 * vec2(dot(uSun, uAxes[0]), dot(uSun, uAxes[1])), 4);
  vec3 normal = uAxes * normalize(vec3(vSpot, sqrt(max(0.05, 1.0 - away * away))));
  float lit = clamp(0.55 + 0.45 * dot(normal, uSun) + (shape - up) * 2.2, 0.0, 1.3);
  vec3 sun = getPass(0.001, uSun.z);
  vec3 sky = texture(uScattering, getTableUv(0.001, uSun.z)).rgb * 7.0;
  vec3 light = vec3(0.80, 0.78, 0.75) / PI * (sun * lit + sky * 0.8);
  light += vLook.z * vec3(1.0, 0.45, 0.14) * 0.35;
  color = vec4(getDayTone(light) * alpha, alpha);
}`;
