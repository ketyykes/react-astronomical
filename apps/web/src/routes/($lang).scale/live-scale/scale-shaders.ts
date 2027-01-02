// 每一種天體都畫在整張畫布上，再以 scissor 限制範圍；座標的單位是 CSS 像素，原點在左上角
export const SCREEN_VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}`;

const COMMON = `
const float PI = 3.14159265;
// 畫布的高度與每個 CSS 像素畫幾個點
uniform float uHeight, uRatio;
// 比例圖在畫布上的範圍：左、上、右、下
uniform vec4 uBox;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

/** 天體只在比例圖的範圍內看得到，邊緣漸漸變淡，才不會蓋到旁邊的文字 */
float getEdge(vec2 at) {
  float side = 1.0 - smoothstep(uBox.z - 0.08 * (uBox.z - uBox.x), uBox.z, at.x);
  return side * smoothstep(uBox.y, uBox.y + 36.0, at.y) * (1.0 - smoothstep(uBox.w - 36.0, uBox.w, at.y));
}
`;

const HEADER = `#version 300 es
precision highp float;
out vec4 color;
${COMMON}
vec2 getPoint() {
  return vec2(gl_FragCoord.x, uHeight * uRatio - gl_FragCoord.y) / uRatio;
}
`;

const NOISE = `
float hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 cell = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  vec4 near = vec4(hash3(cell), hash3(cell + o.yxx), hash3(cell + o.xyx), hash3(cell + o.yyx));
  vec4 far = vec4(hash3(cell + o.xxy), hash3(cell + o.yxy), hash3(cell + o.xyy), hash3(cell + o.yyy));
  vec4 depth = mix(near, far, f.z);
  vec2 row = mix(depth.xz, depth.yw, f.x);
  return mix(row.x, row.y, f.y);
}

float fbm(vec3 p) {
  float sum = 0.0, size = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += size * noise(p);
    p = p * 2.03 + 11.7;
    size *= 0.5;
  }
  return sum;
}
`;

/** 背景：人到聖母峰是日落後的天空，往上變成太空，再遠是星系之間 */
export const BACKDROP_FRAGMENT = `${HEADER}
// 地面的高度、縮放值、天空與星星各有多亮
uniform float uGround, uZoom, uDusk, uStars, uGalaxies;
// 縮放的中心
uniform vec2 uOrigin;
uniform vec3 uSpace;

const float LAYERS = 5.0;

/** 一層層的星星；往外縮放時往中心靠攏，遠處再出現新的。大部分的位置附近沒有東西，盡早略過 */
vec3 getStars(vec2 at) {
  vec3 sum = vec3(0.0);
  for (float i = 0.0; i < LAYERS; i++) {
    float depth = fract(i / LAYERS + uZoom * 0.22);
    float scale = exp2(-2.0 * depth) * 150.0;
    vec2 p = (at - uOrigin) / scale + i * 17.3;
    vec2 cell = floor(p);
    float pick = hash(cell);
    bool hasStar = pick >= 0.45 && uStars > 0.0;
    bool hasGalaxy = pick < 0.20 && uGalaxies > 0.0;
    if (!hasStar && !hasGalaxy) continue;
    vec2 middle = 0.15 + 0.7 * vec2(hash(cell + 3.1), hash(cell + 7.7));
    vec2 off = (fract(p) - middle) * scale;
    if (dot(off, off) > (hasStar ? 200.0 : 700.0)) continue;
    float strength = pow(hash(cell + 1.3), 5.0);
    float fade = sin(PI * depth);
    if (hasStar) {
      float size = 0.6 + 0.85 * strength;
      float glow = exp(-dot(off, off) / (size * size)) * (0.25 + strength) + 0.05 * strength * exp(-length(off) / 3.0);
      vec3 tint = mix(vec3(1.0, 0.82, 0.62), vec3(0.72, 0.84, 1.0), hash(cell + 5.9));
      sum += tint * glow * fade * uStars;
    } else {
      // 遠處的星系：橢圓形的小光斑
      float turn = hash(cell + 9.1) * PI;
      vec2 axis = vec2(cos(turn), sin(turn));
      vec2 flat2 = vec2(dot(off, axis), dot(off, vec2(-axis.y, axis.x)) * (1.3 + 3.0 * hash(cell + 4.4)));
      float reach = 1.0 + 3.2 * strength;
      vec3 hue = mix(vec3(1.0, 0.78, 0.55), vec3(0.62, 0.76, 1.0), hash(cell + 2.2));
      sum += hue * (0.18 + 0.7 * strength) * exp(-length(flat2) / reach) * fade * uGalaxies;
    }
  }
  return sum;
}

void main() {
  vec2 at = getPoint();
  // 比例圖右邊與下面是文字，星星調暗才不會像標點
  float reading = max(smoothstep(uBox.z, uBox.z + 20.0, at.x), smoothstep(uBox.w, uBox.w + 20.0, at.y));
  vec3 stars = getStars(at) * (1.0 - 0.7 * reading);
  vec3 shown = uSpace + stars;
  if (uDusk > 0.0) {
    float unit = uBox.z - uBox.x;
    float up = (uGround - at.y) / unit;
    // 貼近地平線是橘色，往上經過粉紅到深藍
    vec3 sky = mix(vec3(0.98, 0.52, 0.22), vec3(0.80, 0.36, 0.34), smoothstep(0.0, 0.10, up));
    sky = mix(sky, vec3(0.34, 0.26, 0.46), smoothstep(0.06, 0.26, up));
    sky = mix(sky, vec3(0.10, 0.17, 0.38), smoothstep(0.18, 0.46, up));
    sky = mix(sky, vec3(0.03, 0.06, 0.17), smoothstep(0.42, 0.85, up));
    float middle = exp(-pow((at.x - uBox.x - unit * 0.42) / (unit * 0.75), 2.0));
    sky *= 0.55 + 0.55 * middle;
    vec3 land = mix(vec3(0.030, 0.028, 0.042), vec3(0.008, 0.010, 0.020), smoothstep(0.0, 0.2, -up));
    vec3 dusk = mix(land, sky + stars * smoothstep(0.35, 0.8, up) * 0.7, smoothstep(-0.5, 0.5, uGround - at.y));
    // 右邊與上下漸漸變回頁面的底色，文字才看得清楚
    dusk = mix(uSpace, dusk, getEdge(at));
    shown = mix(shown, dusk, uDusk);
  }
  color = vec4(shown + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

/** 球體：有貼圖的行星與月球，以及自己發光的恆星 */
export const SPHERE_FRAGMENT = `${HEADER}
${NOISE}
uniform vec2 uCenter;
uniform float uRadius, uTime;
uniform sampler2D uSurface;
// 貼圖涵蓋的經度（度）；沒有貼圖時是 0
uniform float uSpan, uTurn, uTilt;
// 恆星的顏色；行星是黑色
uniform vec3 uGlow;
// 對流的紋路大小、明暗，以及邊緣起伏
uniform vec3 uBoil;
// 大氣層的顏色
uniform vec3 uAir;
// 行星照到陽光的亮度
uniform float uBright;

const vec3 SUNLIGHT = normalize(vec3(-0.62, 0.30, 0.72));

vec3 getSurface(vec3 spot, float pixels) {
  float longitude = atan(spot.x, spot.z) + uTurn;
  float latitude = asin(clamp(spot.y, -1.0, 1.0));
  vec2 uv = vec2(degrees(longitude) / uSpan + 0.5, 0.5 - latitude / PI);
  // 接縫兩邊的經度差一圈，自己算要用多小的貼圖
  float width = float(textureSize(uSurface, 0).x) * 360.0 / uSpan;
  return textureLod(uSurface, uv, max(0.0, log2(width / (2.0 * PI * pixels)))).rgb;
}

void main() {
  vec2 at = getPoint();
  vec2 p = (at - uCenter) / uRadius;
  p.y = -p.y;
  float pixel = 1.0 / (uRadius * uRatio);
  float away = length(p);
  bool isStar = uGlow.r > 0.0;
  float rim = 1.0;
  if (uBoil.z > 0.0) rim += uBoil.z * (fbm(vec3(p / max(away, 1e-4) * 2.2, uTime * 0.05)) - 0.47);
  float cover = 1.0 - smoothstep(rim - 1.5 * pixel, rim, away);
  vec3 light = vec3(0.0);

  if (cover > 0.0) {
    vec2 q = p / rim;
    vec3 normal = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
    float c = cos(uTilt), s = sin(uTilt);
    vec3 spot = vec3(c * normal.x - s * normal.y, s * normal.x + c * normal.y, normal.z);
    if (isStar) {
      float turn = uTurn;
      vec3 moved = vec3(cos(turn) * spot.x + sin(turn) * spot.z, spot.y, cos(turn) * spot.z - sin(turn) * spot.x);
      float cells = fbm(moved * uBoil.x + vec3(0.0, 0.0, uTime * 0.06));
      cells += 0.5 * (fbm(moved * uBoil.x * 3.1 - vec3(uTime * 0.05)) - 0.47);
      vec3 tint = uGlow * (1.0 + uBoil.y * (cells - 0.47) * vec3(1.6, 3.4, 4.2));
      if (uSpan > 0.0) tint *= 0.55 + 0.9 * pow(getSurface(spot, uRadius * uRatio), vec3(1.4));
      // 邊緣較暗、較紅
      light = max(tint, 0.0) * mix(vec3(0.62, 0.42, 0.30), vec3(1.22), pow(normal.z, 0.55));
    } else {
      vec3 albedo = pow(getSurface(spot, uRadius * uRatio), vec3(2.2));
      float sun = dot(normal, SUNLIGHT);
      float day = smoothstep(-0.06, 0.35, sun) * (0.35 + 0.75 * max(sun, 0.0));
      light = albedo * (day * uBright + 0.012);
      // 大氣層在邊緣較厚
      light += uAir * pow(1.0 - normal.z, 2.4) * smoothstep(-0.25, 0.5, sun) * 1.1;
    }
  }

  // 圓面以外的光；很大的天體只留窄窄一圈，才不會蓋到旁邊較小的
  float beyond = max(0.0, away - rim) * uRadius;
  float reach = min(uRadius * 0.13, 20.0);
  vec3 halo = vec3(0.0);
  if (isStar) {
    halo = uGlow * (0.16 * exp(-beyond / reach) + 0.30 * exp(-beyond / (reach * 0.22)));
    halo *= 1.0 - smoothstep(reach * 3.0, reach * 6.0, beyond);
  } else if (uAir.b > 0.0) {
    float lit = smoothstep(-0.4, 0.6, dot(vec3(p / max(away, 1e-4), 0.0), SUNLIGHT));
    halo = uAir * 0.6 * lit * exp(-beyond / min(uRadius * 0.025, 9.0));
  }
  light = mix(halo, light, cover);
  light = pow(1.0 - exp(-light * 1.35), vec3(1.0 / 2.2));
  float edge = getEdge(at);
  color = vec4(light, cover) * edge;
}`;

/** 照片：依天體在照片裡的大小放大，邊緣漸漸變淡 */
export const PHOTO_FRAGMENT = `${HEADER}
uniform vec2 uCenter;
// 照片寬、高的一半（CSS 像素）
uniform vec2 uHalf;
uniform sampler2D uPhoto;
// 從離中心多遠開始變淡、到哪裡完全看不見（照片寬、高的一半是 1）
uniform vec2 uFade;
// 背景有多黑、亮度，以及是否蓋住後面的星星
uniform float uBlack, uBright, uSolid;
// 背景收起多少：去掉照片中透明的部分（台灣周圍的海）
uniform float uCut;

void main() {
  vec2 at = getPoint();
  vec2 p = (at - uCenter) / uHalf;
  float shade = 1.0 - smoothstep(uFade.x, uFade.y, length(p));
  if (shade <= 0.0) discard;
  float level = max(0.0, log2(float(textureSize(uPhoto, 0).x) / (2.0 * uHalf.x * uRatio)));
  vec4 picture = textureLod(uPhoto, p * 0.5 + 0.5, level);
  shade *= mix(1.0, picture.a, uCut);
  vec3 light = picture.rgb;
  light = max(light - uBlack, 0.0) / (1.0 - uBlack) * uBright;
  float peak = max(light.r, max(light.g, light.b));
  float cover = mix(smoothstep(0.0, 0.5, peak), 1.0, uSolid);
  color = vec4(min(light, 1.0), cover) * shade * getEdge(at);
}`;

/** 橢圓形的淡淡輪廓，往內逐漸消失 */
export const EDGE_FRAGMENT = `${HEADER}
uniform vec2 uCenter, uHalf;
uniform float uBright;

void main() {
  vec2 at = getPoint();
  float inside = (1.0 - length((at - uCenter) / uHalf)) * uHalf.x;
  if (inside <= 0.0) discard;
  float line = smoothstep(0.0, 1.0, inside) * (1.0 - smoothstep(1.0, 2.5, inside));
  vec3 light = vec3(0.50, 0.64, 0.95) * (0.30 * line + 0.16 * exp(-inside / 45.0));
  color = vec4(light * uBright * getEdge(at), 0.0);
}`;

/** 太陽系的行星軌道，由正上方看；行星後面拖著淡淡的軌跡 */
export const ORBITS_FRAGMENT = `${HEADER}
uniform vec2 uCenter;
uniform float uRadius;
// 軌道半徑（海王星是 1）與行星目前的角度
uniform vec2 uOrbits[8];
uniform vec3 uColors[8];

void main() {
  vec2 at = getPoint();
  vec2 p = at - uCenter;
  float away = length(p);
  if (away > uRadius * 1.05) discard;
  float turn = atan(-p.y, p.x);
  vec3 light = vec3(1.0, 0.72, 0.40) * (0.9 * exp(-away / 5.0) + 0.35 * exp(-away / (uRadius * 0.07)))
             + vec3(0.20, 0.16, 0.12) * exp(-away / (uRadius * 0.30)) * 0.5;
  light += vec3(0.05, 0.07, 0.12) * (1.0 - smoothstep(uRadius - 1.0, uRadius, away)) * 0.5;
  for (int i = 0; i < 8; i++) {
    float radius = uOrbits[i].x * uRadius;
    float off = abs(away - radius);
    // 離行星愈遠，軌跡愈淡
    float behind = mod(uOrbits[i].y - turn, 2.0 * PI);
    float trail = 0.22 + 0.9 * exp(-behind * 1.1);
    float line = exp(-off * off / 0.7) + 0.22 * exp(-off / 4.0);
    light += uColors[i] * line * trail * smoothstep(2.0, 9.0, radius);
    vec2 planet = radius * vec2(cos(uOrbits[i].y), -sin(uOrbits[i].y));
    float gap = length(p - planet);
    light += (uColors[i] * 0.7 + 0.5) * (exp(-gap * gap / 5.0) * 1.6 + 0.35 * exp(-gap / 5.0)) * smoothstep(2.0, 9.0, radius);
  }
  light = 1.0 - exp(-light * 1.3);
  color = vec4(light, max(light.r, max(light.g, light.b)) * 0.6) * getEdge(at);
}`;

/** 黑洞：黑色的圓是事件視界，外面是示意的發光氣體 */
export const HOLE_FRAGMENT = `${HEADER}
${NOISE}
uniform vec2 uCenter;
uniform float uRadius, uTime;

void main() {
  vec2 at = getPoint();
  vec2 p = (at - uCenter) / uRadius;
  // 很大的時候只留窄窄一圈光，才不會蓋到旁邊較小的天體
  float narrow = min(1.0, 150.0 / uRadius);
  float c = cos(0.32), s = sin(0.32);
  p = mat2(c, s, -s, c) * p;
  float away = length(p);
  float pixel = 1.0 / (uRadius * uRatio);
  float cover = 1.0 - smoothstep(1.0 - 1.5 * pixel, 1.0, away);
  if (away > 1.95) discard;
  // 氣體盤的前半橫過黑洞前方，其他地方全黑
  if (cover == 1.0 && (p.y > 0.0 || p.y < -0.36)) {
    color = vec4(0.0, 0.0, 0.0, getEdge(at));
    return;
  }

  // 貼著邊緣的一圈光
  float wide = max(min(0.012, 4.0 / uRadius), 1.2 * pixel);
  vec3 light = vec3(1.0, 0.80, 0.55) * 1.7 * exp(-pow((away - 1.0 - wide) / wide, 2.0));
  light += vec3(1.0, 0.45, 0.16) * 0.55 * exp(-max(away - 1.0, 0.0) / (0.07 * narrow));
  // 後方的氣體盤被彎到上下兩側，形成一圈光暈
  float turn = atan(p.y, p.x);
  float stream = fbm(vec3(cos(turn + 3.0 / away - uTime * 0.10) * 2.0, sin(turn + 3.0 / away - uTime * 0.10) * 2.0, away * 9.0));
  float halo = smoothstep(1.0, 1.06, away) * exp(-(away - 1.0) / (0.16 * narrow));
  // 靠近我們的一側較亮
  float beam = 1.0 - 0.45 * p.x / max(away, 0.4);
  light += vec3(1.0, 0.56, 0.24) * halo * (0.5 + 1.5 * stream) * beam * 0.9;
  light *= 1.0 - cover;
  // 斜著看的氣體盤：後半被黑洞擋住，前半在黑洞前面
  vec2 flatten = vec2(p.x, p.y / 0.18);
  float reach = length(flatten);
  float disk = narrow * smoothstep(1.12, 1.34, reach) * (1.0 - smoothstep(1.45, 1.92, reach));
  if (p.y > 0.0) disk *= 1.0 - cover;
  float angle = atan(flatten.y, flatten.x) + uTime * 0.35 / reach;
  float grain = fbm(vec3(cos(angle) * 1.6, sin(angle) * 1.6, reach * 11.0));
  light += vec3(1.0, 0.64, 0.32) * disk * (0.25 + 1.9 * grain * grain * 2.0) * beam;
  light *= 1.0 - smoothstep(1.5, 1.95, away);
  light = pow(1.0 - exp(-light * 1.5), vec3(1.0 / 1.7));
  float glow = max(light.r, max(light.g, light.b));
  color = vec4(light, max(cover, glow * 0.8)) * getEdge(at);
}`;

/** 許多光點組成的天體：星團、歐特雲與各種星系的分布 */
export const POINTS_VERTEX = `#version 300 es
precision highp float;
${COMMON}
layout(location = 0) in vec3 aSpot;
// 顏色與亮度
layout(location = 1) in vec4 aColor;
uniform vec2 uCenter, uScreen;
uniform float uRadius, uTurn, uTilt, uBright, uSize;
out vec4 vColor;

void main() {
  float c = cos(uTurn), s = sin(uTurn);
  vec3 spot = vec3(c * aSpot.x + s * aSpot.z, aSpot.y, c * aSpot.z - s * aSpot.x);
  c = cos(uTilt), s = sin(uTilt);
  spot = vec3(spot.x, c * spot.y - s * spot.z, s * spot.y + c * spot.z);
  vec2 at = uCenter + uRadius * vec2(spot.x, -spot.y);
  float strength = aColor.a * uBright;
  // 太小畫不出來的點改用較淡的顏色
  float size = uSize * (2.0 + 2.6 * strength) * (1.0 + 0.25 * spot.z);
  vColor = vec4(aColor.rgb, min(1.0, 0.08 + 1.7 * strength) * getEdge(at) * (0.8 + 0.2 * spot.z));
  gl_PointSize = max(size, 2.0) * uRatio;
  gl_Position = vec4(at / uScreen * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

export const POINTS_FRAGMENT = `#version 300 es
precision highp float;
in vec4 vColor;
out vec4 color;
void main() {
  float away = length(gl_PointCoord * 2.0 - 1.0);
  float glow = exp(-away * away * 5.0) * smoothstep(1.0, 0.7, away);
  color = vec4(vColor.rgb * vColor.a * glow, 0.0);
}`;
