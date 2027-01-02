import { EARTH_SURFACE } from "@/lib/webgl/earth-surface";

// 位置都以裁切空間表示；uView 的三欄是畫面右方、上方與朝向鏡頭的方向（赤道座標）
export const SCREEN_VERTEX = `#version 300 es
uniform vec2 uCenter, uUnit;
out vec2 vSpot;
void main() {
  vec2 position = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  gl_Position = vec4(position, 0.0, 1.0);
  // 離畫面上地球中心的位置，單位是 CSS 像素
  vSpot = (position - uCenter) / uUnit;
}`;

/** 太陽的光芒；太陽本身依真正的大小，光暈是鏡頭的效果 */
export const SUN_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
uniform vec2 uSpot;
uniform float uSize;
out vec4 color;
void main() {
  vec2 off = vSpot - uSpot;
  float away = length(off);
  float core = 1.0 - smoothstep(uSize - 1.0, uSize + 1.0, away);
  float glow = 0.85 * exp(-away / (uSize * 1.6)) + 0.30 * exp(-away / (uSize * 7.0)) + 0.10 * exp(-away / (uSize * 26.0));
  // 光圈葉片造成的細長光芒
  float turn = atan(off.y, off.x);
  float rays = pow(abs(cos(turn * 3.0 + 0.35)), 60.0) * exp(-away / (uSize * 9.0)) * 0.35;
  vec3 light = vec3(1.0, 0.93, 0.80) * (glow + rays) + vec3(1.0) * core;
  color = vec4(min(light, 1.0), 0.0);
}`;

/** 地球：透視的視線與球面相交，再交給共用的著色 */
export const EARTH_FRAGMENT = `#version 300 es
${EARTH_SURFACE}
in vec2 vSpot;
uniform mat3 uView;
// 從鏡頭的位置正對地球時的三個方向（赤道座標）；uAxes 是同樣的方向換成隨地球轉動的座標
uniform mat3 uFace;
// 鏡頭的位置（地球半徑）
uniform vec3 uPosition;
// 焦距與每個 CSS 像素畫幾個點
uniform float uFocal, uRatio;
out vec4 color;

void main() {
  vec3 ray = normalize(uView * vec3(vSpot, -uFocal));
  float along = -dot(uPosition, ray);
  vec3 nearest = uPosition + along * ray;
  float radius = length(nearest);
  float pixel = along / (uFocal * uRatio);
  float cover = 1.0 - smoothstep(1.0 - pixel, 1.0, radius);
  // 大氣層在太空中看是薄薄一層，離得遠時至少留幾個像素
  float stretch = min(1.0, 0.022 / (pixel * 1.5));
  vec3 rim = vec3(nearest * uFace);
  vec3 light = getHalo(1.0 + max(0.0, radius - 1.0) * stretch, dot(uAxes * (rim / max(radius, 1e-4)), uSun));
  if (cover > 0.0) {
    vec3 hit = nearest - sqrt(max(0.0, 1.0 - radius * radius)) * ray;
    // 貼圖的著色以平行投影計算，只需要表面那一點的方向
    vec2 disc = (hit * uFace).xy;
    light = mix(light, pow(getSurface(disc, 1.0), vec3(1.0 / 2.2)), cover);
  }
  color = vec4(min(light, 1.0), cover);
}`;

/** 月球：這麼遠只看得到一個小小的圓 */
export const MOON_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
uniform vec2 uSpot;
uniform float uSize, uRatio;
// 太陽的方向，以畫面右方、上方與朝向鏡頭表示
uniform vec3 uLight;
out vec4 color;
void main() {
  vec2 p = (vSpot - uSpot) / uSize;
  float away = length(p);
  float cover = 1.0 - smoothstep(1.0 - 1.5 / (uSize * uRatio), 1.0, away);
  vec3 normal = vec3(p, sqrt(max(0.0, 1.0 - dot(p, p))));
  float day = pow(max(0.0, dot(normal, uLight)), 0.6);
  color = vec4(vec3(0.80, 0.78, 0.74) * (day + 0.03), 1.0) * cover;
}`;

export const LINE_VERTEX = `#version 300 es
// 裁切空間的位置與亮度
layout(location = 0) in vec4 aPoint;
out vec2 vLine;
void main() {
  gl_Position = vec4(aPoint.xy, 0.0, 1.0);
  vLine = aPoint.zw;
}`;

export const LINE_FRAGMENT = `#version 300 es
precision mediump float;
in vec2 vLine;
uniform vec3 uColor;
out vec4 color;
void main() {
  // vLine.y 由線的一側 -1 到另一側 1
  float soft = 1.0 - smoothstep(0.35, 1.0, abs(vLine.y));
  color = vec4(uColor * soft * vLine.x, 0.0);
}`;

/** 從遠處看時，阿波菲斯是一個光點 */
export const DOT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
uniform vec2 uSpot;
uniform float uSize;
out vec4 color;
void main() {
  float away = length(vSpot - uSpot);
  float core = 1.0 - smoothstep(uSize - 1.0, uSize + 0.5, away);
  color = vec4(vec3(1.0, 0.80, 0.42) * (core + 0.55 * exp(-away / uSize)), core);
}`;

export const ROCK_VERTEX = `#version 300 es
layout(location = 0) in vec3 aSpot;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in float aShade;
precision highp float;
uniform mat3 uView, uSpin;
// 石頭中心在畫面上的位置、每個 CSS 像素的大小、焦距，以及離鏡頭幾倍的石頭半徑
uniform vec2 uCenter, uUnit;
uniform float uFocal, uDistance;
out vec3 vNormal, vSpot;
out float vShade;
void main() {
  // 轉到赤道座標，再換成鏡頭的方向；正交矩陣反過來乘就是反矩陣
  vec3 turned = uSpin * aSpot;
  vec3 seen = turned * uView;
  float depth = uDistance - seen.z;
  vec2 place = seen.xy / depth * uFocal * uUnit;
  gl_Position = vec4(uCenter + place, (depth - uDistance) / 3.0, 1.0);
  vNormal = uSpin * aNormal;
  vSpot = aSpot;
  vShade = aShade;
}`;

export const ROCK_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal, vSpot;
in float vShade;
// 太陽與地球的方向（赤道座標），以及地球反射的光有多強
uniform vec3 uSun, uEarth;
uniform float uEarthLight;
uniform mat3 uSpin;
out vec4 color;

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
}

/** 碎石與砂礫造成的細小起伏 */
float getGrain(vec3 p) {
  return noise(p * 34.0) * 0.55 + noise(p * 83.0) * 0.30 + noise(p * 190.0) * 0.15;
}

void main() {
  vec3 normal = normalize(vNormal);
  // 沿石頭的三個方向各取一點，算出細小起伏的方向；顆粒比畫面的點還小時逐漸變平
  float pixel = length(dFdx(vSpot));
  float reach = max(0.004, pixel);
  float grain = getGrain(vSpot);
  vec3 slope = vec3(
    getGrain(vSpot + vec3(reach, 0.0, 0.0)),
    getGrain(vSpot + vec3(0.0, reach, 0.0)),
    getGrain(vSpot + vec3(0.0, 0.0, reach))
  ) - grain;
  float clear = 1.0 - smoothstep(0.004, 0.02, pixel);
  float facing = dot(normal, uSun);
  normal = normalize(normal - uSpin * slope / reach * 0.018 * clear);

  vec3 albedo = mix(vec3(0.30, 0.26, 0.22), vec3(0.46, 0.41, 0.35), grain) * vShade;
  // 大面已經背光的地方，細小的起伏也照不到
  float sun = max(0.0, dot(normal, uSun)) * smoothstep(-0.1, 0.12, facing);
  // 背光面只有星光與地球反射的光
  vec3 light = vec3(1.0, 0.96, 0.90) * sun * 1.9
    + vec3(0.36, 0.56, 0.95) * max(0.0, dot(normal, uEarth) * 0.7 + 0.3) * uEarthLight
    + vec3(0.016, 0.018, 0.024);
  color = vec4(pow(1.0 - exp(-albedo * light * 1.5), vec3(1.0 / 2.2)), 1.0);
}`;
