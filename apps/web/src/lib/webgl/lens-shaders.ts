// 光線被重力彎曲後的星空。光線表的格式見 lib/physics/wormhole.ts；穿過中央的光線抵達另一側的天空，
// 其餘留在觀察者這一側，兩側天空共用同一組座標。

// 三個角都在畫面外的三角形，涵蓋整個畫面
export const SCREEN_VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

// 數值固定的立體雜訊，用來產生銀河、星雲等紋理
export const NOISE = `
float hash(ivec3 p) {
  uvec3 q = uvec3(p) * uvec3(374761393u, 668265263u, 2146249080u);
  uint h = q.x ^ q.y ^ q.z;
  h = (h ^ (h >> 13)) * 1274126177u;
  h = (h ^ (h >> 16)) * 2246822519u;
  h ^= h >> 13;
  return float(h) / 4294967296.0;
}

float noise(vec3 p) {
  ivec3 i = ivec3(floor(p));
  vec3 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec4 low = vec4(hash(i), hash(i + ivec3(1, 0, 0)), hash(i + ivec3(0, 1, 0)), hash(i + ivec3(1, 1, 0)));
  vec4 high = vec4(hash(i + ivec3(0, 0, 1)), hash(i + ivec3(1, 0, 1)), hash(i + ivec3(0, 1, 1)), hash(i + ivec3(1, 1, 1)));
  vec4 plane = mix(low, high, f.z);
  vec2 line = mix(plane.xy, plane.zw, f.y);
  return mix(line.x, line.y, f.x);
}

// 多層雜訊疊加，結果約在 0 到 1 之間
float fbm(vec3 direction, float frequency, int octaves, float seed) {
  float sum = 0.0;
  float total = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < octaves; i++) {
    sum += amplitude * noise(direction * frequency + seed * vec3(1.0, 1.7, -1.0));
    total += amplitude;
    amplitude *= 0.52;
    frequency *= 2.07;
  }
  return sum / total;
}`;

/** 把一側的天空（不含星點）畫進立方體貼圖的一面；整個過程只在一開始執行一次 */
export const SKY_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform mat3 uFace;
uniform float uFaceSize;
uniform bool uIsNearSky;
out vec4 color;

${NOISE}

// 這一側：冷色，有一條帶著塵埃的銀河
vec3 getNearSky(vec3 d) {
  float band = dot(d, normalize(vec3(-0.44, 0.86, -0.27))) + (fbm(d, 2.6, 4, 7.0) - 0.5) * 0.16;
  float core = smoothstep(0.1, 1.0, dot(d, normalize(vec3(0.62, 0.42, 0.62))));
  float glow = 0.0;
  // 離銀河太遠的地方沒有光，不必計算細節
  if (abs(band) < 0.5) {
    float cloud = smoothstep(0.25, 0.8, fbm(d, 6.0, 5, 21.0));
    float width = 0.12 + 0.03 * core;
    float wide = exp(-band * band / (2.0 * width * width)) * (0.25 + 0.9 * cloud);
    float thin = exp(-band * band / 0.005) * (0.2 + 1.1 * cloud);
    float dust = 0.9 * exp(-(band + 0.012) * (band + 0.012) / 0.0032) * smoothstep(0.42, 0.66, fbm(d, 8.0, 5, 40.0));
    glow = (0.5 * wide + 0.8 * thin) * (0.55 + 0.8 * core) * (1.0 - dust);
  }
  float base = 0.006 + 0.012 * fbm(d, 2.0, 3, 3.0);
  return base * vec3(0.35, 0.75, 1.9) + glow * mix(vec3(0.09, 0.19, 0.42), vec3(0.27, 0.31, 0.42), core);
}

// 另一側：暖色，布滿星雲
vec3 getFarSky(vec3 d) {
  vec3 warp = vec3(fbm(d, 1.1, 4, 60.0), fbm(d, 1.1, 4, 71.0), fbm(d, 1.1, 4, 83.0));
  vec3 q = d + 0.9 * (warp - 0.5);
  float gas = smoothstep(0.28, 0.78, fbm(q, 1.15, 5, 90.0));
  float rose = smoothstep(0.32, 0.8, fbm(q, 1.0, 5, 120.0));
  float dark = smoothstep(0.42, 0.78, fbm(q, 1.9, 5, 150.0));
  float glow = smoothstep(-0.35, 1.0, dot(d, normalize(vec3(-0.45, 0.3, 0.84))));
  glow *= glow;
  float light = (1.0 - 0.8 * dark) * (0.3 + 0.95 * glow);
  return vec3(0.022, 0.009, 0.01)
    + light * (gas * vec3(0.6, 0.235, 0.05) + rose * vec3(0.2, 0.035, 0.085))
    + gas * gas * glow * vec3(0.55, 0.36, 0.14);
}

void main() {
  vec3 direction = normalize(uFace * vec3(gl_FragCoord.xy / uFaceSize * 2.0 - 1.0, 1.0));
  vec3 light = uIsNearSky ? getNearSky(direction) : getFarSky(direction);
  color = vec4(1.0 - exp(-1.55 * light), 1.0);
}`;

// 查表的兩半各自單調遞增：前半是另一側，後半是同側
export const VIEW_UNIFORMS = `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uTable;
uniform float uCriticalAngle;
uniform float uSoftening;
// 指向中心的單位向量
uniform vec3 uCenter;
// 觀察者在近側（冷色天空）還是遠側
uniform bool uIsNearSide;
// 相機的右、上、前
uniform mat3 uCamera;
uniform vec2 uResolution;
// 視角 1 弧度在畫面中央對應的像素數
uniform float uFocal;
const float PI = 3.141592653589793;
`;

// 與 getTableIndex 相同；回傳相鄰兩列與內插比例，內插只在所屬的一半之內
export const TABLE_LOOKUP = `
ivec2 getRows(float viewAngle, bool isThrough, out float ratio) {
  int half_ = textureSize(uTable, 0).x / 2;
  float range = isThrough ? uCriticalAngle : PI - uCriticalAngle;
  float distance_ = max(isThrough ? uCriticalAngle - viewAngle : viewAngle - uCriticalAngle, 0.0);
  float u = log(1.0 + distance_ / uSoftening) / log(1.0 + range / uSoftening);
  float index = clamp(u, 0.0, 1.0) * float(half_ - 1);
  int step_ = min(int(index), half_ - 2);
  int first = isThrough ? half_ - 1 - step_ : half_ + step_;
  ratio = index - float(step_);
  return ivec2(first, isThrough ? first - 1 : first + 1);
}

float getEndValue(ivec2 rows, float ratio) {
  return mix(texelFetch(uTable, ivec2(rows.x, 0), 0).r, texelFetch(uTable, ivec2(rows.y, 0), 0).r, ratio);
}`;

/** 每個像素依夾角查表，找出光線來自哪一側的哪個方向 */
export const VIEW_FRAGMENT = `#version 300 es
${VIEW_UNIFORMS}
precision highp samplerCube;
uniform samplerCube uNearSky;
uniform samplerCube uFarSky;
out vec4 color;

${TABLE_LOOKUP}

float getSkyAngle(float viewAngle, bool isThrough) {
  float ratio;
  ivec2 rows = getRows(viewAngle, isThrough, ratio);
  return getEndValue(rows, ratio);
}

// footprint 是取樣點涵蓋的天空角度，涵蓋越多就取越模糊的層級
vec3 sampleSky(bool isNearSky, vec3 direction, float footprint) {
  if (isNearSky) {
    return textureLod(uNearSky, direction, log2(footprint * float(textureSize(uNearSky, 0).x) / (0.5 * PI))).rgb;
  }
  return textureLod(uFarSky, direction, log2(footprint * float(textureSize(uFarSky, 0).x) / (0.5 * PI))).rgb;
}

// 對像素涵蓋的夾角範圍取平均。越靠近臨界角，一個像素涵蓋的天空越長，因此沿著徑向多取幾點
vec3 integrateSky(bool isThrough, float from, float to, vec3 outward, float pixel) {
  float previous = getSkyAngle(from, isThrough);
  float span = abs(getSkyAngle(to, isThrough) - previous);
  float viewAngle = 0.5 * (from + to);
  float across = pixel * abs(sin(previous + 0.5 * span)) / max(sin(viewAngle), 1e-4);
  int count = int(clamp(ceil(span / max(2.0 * across, 0.02)), 1.0, 12.0));
  bool isNearSky = isThrough != uIsNearSide;
  vec3 sum = vec3(0.0);
  for (int i = 1; i <= count; i++) {
    float next = getSkyAngle(mix(from, to, float(i) / float(count)), isThrough);
    float angle = 0.5 * (previous + next);
    vec3 direction = uCenter * cos(angle) + outward * sin(angle);
    sum += sampleSky(isNearSky, direction, max(across, abs(next - previous)));
    previous = next;
  }
  return sum / float(count);
}

void main() {
  vec3 ray = vec3((gl_FragCoord.xy - 0.5 * uResolution) / uFocal, 1.0);
  float pixel = 1.0 / (uFocal * length(ray));
  vec3 view = normalize(uCamera * ray);
  float cosine = dot(view, uCenter);
  vec3 perpendicular = view - uCenter * cosine;
  float sine = length(perpendicular);
  // 不用 acos：接近 0 度與 180 度時誤差太大
  float viewAngle = atan(sine, cosine);
  vec3 outward = perpendicular / max(sine, 1e-7);

  float from = max(viewAngle - 0.5 * pixel, 0.0);
  float to = min(viewAngle + 0.5 * pixel, PI);
  // 像素落在臨界角外的比例，讓邊緣平滑
  float outside = clamp((viewAngle - uCriticalAngle) / pixel + 0.5, 0.0, 1.0);
  vec3 light = vec3(0.0);
  if (outside < 1.0) {
    light += (1.0 - outside) * integrateSky(true, from, min(to, uCriticalAngle), outward, pixel);
  }
  if (outside > 0.0) {
    light += outside * integrateSky(false, max(from, uCriticalAngle), to, outward, pixel);
  }

  // 加上不到一階的雜訊，避免暗處出現色階
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color = vec4(pow(light, vec3(1.0 / 1.75)) + dither / 255.0, 1.0);
}`;

/** 星點：反查每顆星出現在哪個夾角，再依放大率決定亮度與拉長的形狀，大小以螢幕像素計 */
export const STAR_VERTEX = `#version 300 es
${VIEW_UNIFORMS}
uniform bool uIsNearSky;
// 每顆星有兩個影像：0 是主要的，1 是從中心另一邊繞過來的
uniform int uImage;
layout(location = 0) in vec3 aDirection;
layout(location = 1) in float aFlux;
layout(location = 2) in float aTone;
out vec3 vPolar;
flat out vec4 vAxes;
flat out vec3 vInverse;
flat out vec4 vStar;
flat out float vViewAngle;
flat out float vSideSign;

const vec3 HIDDEN = vec3(2.0, 2.0, 2.0);

float getAngle(int index) {
  return texelFetch(uTable, ivec2(index, 0), 0).r;
}

void main() {
  gl_Position = vec4(HIDDEN, 1.0);
  float cosine = dot(aDirection, uCenter);
  vec3 perpendicular = aDirection - uCenter * cosine;
  float sine = length(perpendicular);
  float skyAngle = atan(sine, cosine);
  vec3 outward = perpendicular / max(sine, 1e-7);
  bool isThrough = uIsNearSky != uIsNearSide;
  if (uImage == 1) {
    outward = -outward;
    skyAngle = isThrough ? 2.0 * PI - skyAngle : -skyAngle;
  }

  // 在查表中二分搜尋 skyAngle
  int half_ = textureSize(uTable, 0).x / 2;
  int low = isThrough ? 0 : half_;
  int high = low + half_ - 1;
  if (skyAngle <= getAngle(low) || skyAngle >= getAngle(high)) return;
  while (high - low > 1) {
    int middle = (low + high) / 2;
    if (getAngle(middle) <= skyAngle) low = middle;
    else high = middle;
  }
  float lowAngle = getAngle(low);
  float cell = getAngle(high) - lowAngle;
  float index = float(low) + (skyAngle - lowAngle) / cell;

  // getTableIndex 的反函式與其導數
  float steps = float(half_ - 1);
  float range = isThrough ? uCriticalAngle : PI - uCriticalAngle;
  float growth = log(1.0 + range / uSoftening);
  float u = isThrough ? 1.0 - index / steps : (index - float(half_)) / steps;
  float scale = uSoftening * exp(u * growth);
  float distance_ = scale - uSoftening;
  float viewAngle = isThrough ? uCriticalAngle - distance_ : uCriticalAngle + distance_;
  // 影像移動 1 弧度時，天空中的位置沿徑向與切向移動多少
  float radialRate = max(cell * steps / (scale * growth), 0.02);
  float tangentRate = max(abs(sin(skyAngle)) / max(sin(viewAngle), 1e-4), 1e-4);

  float sineView = sin(viewAngle);
  float cosineView = cos(viewAngle);
  vec3 around = cross(uCenter, outward);
  vec3 view = (uCenter * cosineView + outward * sineView) * uCamera;
  if (view.z < 0.05) return;

  // 太小的畫面上，同樣多的星星會擠在一起，因此依每個像素涵蓋的天空減弱
  float reference = uFocal / 600.0;
  float magnification = 1.0 / max(radialRate * tangentRate, 1e-3) * min(reference * reference, 1.0);
  float gain = magnification < 1.0 ? pow(magnification, 0.45) : pow(min(magnification, 12.0), 0.65);
  float brightness = min(1.3 * pow(aFlux, 0.68) * gain, 1.5);
  brightness *= smoothstep(0.03, 0.07, brightness);
  if (brightness <= 0.0) return;

  // 徑向與切向各移動 1 弧度時，在畫面上移動的像素
  vec3 radial = (outward * cosineView - uCenter * sineView) * uCamera;
  vec3 tangent = around * uCamera;
  vec2 radialPixels = uFocal * (radial.xy * view.z - view.xy * radial.z) / (view.z * view.z);
  vec2 tangentPixels = uFocal * (tangent.xy * view.z - view.xy * tangent.z) / (view.z * view.z);

  // 高斯形狀的共變異數：螢幕上的基本大小，加上被放大的星點本身
  float spread = (0.55 + 0.5 * min(brightness, 1.0)) * max(reference, 1.0);
  float source = 0.55 / uFocal;
  vec2 radialSource = radialPixels * source / radialRate;
  vec2 tangentSource = tangentPixels * min(source / tangentRate, 0.09);
  float xx = spread * spread + radialSource.x * radialSource.x + tangentSource.x * tangentSource.x;
  float yy = spread * spread + radialSource.y * radialSource.y + tangentSource.y * tangentSource.y;
  float xy = radialSource.x * radialSource.y + tangentSource.x * tangentSource.y;
  vInverse = vec3(yy, xx, -xy) / (xx * yy - xy * xy);

  // 涵蓋整個形狀的四邊形；長弧往圓心彎，因此朝圓心多留一些
  vec2 along = normalize(tangentPixels);
  vec2 inward = vec2(-along.y, along.x);
  if (dot(inward, radialPixels) > 0.0) inward = -inward;
  float length_ = 3.2 * sqrt(along.x * along.x * xx + along.y * along.y * yy + 2.0 * along.x * along.y * xy) + 1.0;
  float width = 3.2 * sqrt(inward.x * inward.x * xx + inward.y * inward.y * yy + 2.0 * inward.x * inward.y * xy) + 1.0;
  float bend = min(length_ / max(length(tangentPixels) * sineView, 1.0), 1.5);
  float sag = length(radialPixels) * sineView * (1.0 - cos(bend));
  vec2 corner = vec2(gl_VertexID % 2, gl_VertexID / 2);
  vec2 offset = along * length_ * (corner.x * 2.0 - 1.0) + inward * mix(-width, width + sag, corner.y);
  vec2 position = uFocal * view.xy / view.z + offset;
  gl_Position = vec4(position / (0.5 * uResolution), 0.0, 1.0);

  // 視線在（往外、繞圈、朝向中心）三個方向的分量，片段著色器據此換回極座標
  vec3 ray = uCamera * vec3(position / uFocal, 1.0);
  vPolar = vec3(dot(ray, outward), dot(ray, around), dot(ray, uCenter));
  vAxes = vec4(radialPixels, tangentPixels * sineView);
  vViewAngle = viewAngle;
  vSideSign = isThrough ? -1.0 : 1.0;
  vec3 tint = uIsNearSky
    ? mix(vec3(0.66, 0.8, 1.0), vec3(1.0, 0.97, 1.0), aTone)
    : mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.92, 0.76), aTone);
  vStar = vec4(tint, brightness);
}`;

export const STAR_FRAGMENT = `#version 300 es
${VIEW_UNIFORMS}
in vec3 vPolar;
flat in vec4 vAxes;
flat in vec3 vInverse;
flat in vec4 vStar;
flat in float vViewAngle;
flat in float vSideSign;
out vec4 color;

void main() {
  float viewAngle = atan(length(vPolar.xy), vPolar.z);
  // 把沿著圓弧的位置拉直成像素座標
  vec2 offset = vAxes.xy * (viewAngle - vViewAngle) + vAxes.zw * atan(vPolar.y, vPolar.x);
  float exponent = vInverse.x * offset.x * offset.x + vInverse.y * offset.y * offset.y
    + 2.0 * vInverse.z * offset.x * offset.y;
  // 星光不會越過臨界角
  float inside = clamp(vSideSign * (viewAngle - uCriticalAngle) * uFocal + 0.5, 0.0, 1.0);
  vec3 light = vStar.rgb * vStar.a * exp(-0.5 * exponent) * inside;
  color = vec4(pow(1.0 - exp(-1.55 * light), vec3(1.0 / 1.75)), 1.0);
}`;
