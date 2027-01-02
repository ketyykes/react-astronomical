// 大氣散射的作法與係數取自 Hillaire 2020〈A Scalable and Production Ready Sky and Atmosphere Rendering Technique〉：
// 先算好穿透率與多次散射的表，再由太陽的高度算出整片天空。長度單位是千公里。
// 論文的係數是給螢幕三原色用的，曙暮光會偏紫；這裡改用 610、550、460 奈米三個波長的值，最後再換成螢幕的顏色

export const SCREEN_VERTEX = `#version 300 es
out vec2 vPosition;
void main() {
  vPosition = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(vPosition, 0.0, 1.0);
}`;

// 所有大氣共用
const COMMON = `
const float PI = 3.14159265;`;

/** 地球的大氣：半徑、成分與散射的方向。換成其他行星時要有同樣的名稱 */
const EARTH_AIR = `
const float GROUND = 6.360;
const float TOP = 6.460;
const vec3 RAYLEIGH = vec3(8.96, 13.56, 27.7);
// 空氣裡的微粒：短波長散射得多一些（Ångström 指數 1.3）
const vec3 MIE = vec3(4.4, 5.0, 6.3);
const vec3 MIE_ABSORPTION = vec3(0.8, 1.0, 1.3);
const vec3 OZONE = vec3(2.5, 1.88, 0.19);
// 地面反照率，以海面為主
const vec3 ALBEDO = vec3(0.1);

/** 某個高度（千公里）的散射與消光係數，每千公里 */
void getMedium(float height, out vec3 rayleigh, out vec3 mie, out vec3 extinction) {
  float kilometers = height * 1000.0;
  float air = exp(-kilometers / 8.0);
  float dust = exp(-kilometers / 1.2);
  rayleigh = RAYLEIGH * air;
  mie = MIE * dust;
  extinction = rayleigh + mie + MIE_ABSORPTION * dust
             + OZONE * max(0.0, 1.0 - abs(kilometers - 25.0) / 15.0);
}

/** 光線轉了一個角度（餘弦）之後，微粒往那個方向散射多少 */
vec3 getDustPhase(float cosine) {
  const float G = 0.8;
  return vec3(3.0 / (8.0 * PI) * (1.0 - G * G) * (1.0 + cosine * cosine)
            / ((2.0 + G * G) * pow(1.0 + G * G - 2.0 * G * cosine, 1.5)));
}`;

// 兩張表的座標換算
const TABLES = `
/** 由圓心距離 r 的一點出發，方向和天頂夾角的餘弦是 mu，到半徑 radius 的球面多遠；碰不到時為負 */
float getDistance(float r, float mu, float radius, bool isNear) {
  float inside = radius * radius - r * r * (1.0 - mu * mu);
  if (inside < 0.0) return -1.0;
  return -r * mu + (isNear ? -1.0 : 1.0) * sqrt(inside);
}

// 太陽接近地平線時顏色變化最快，因此越靠近水平方向分得越細
vec2 getTableUv(float height, float mu) {
  return vec2(0.5 + 0.5 * sign(mu) * sqrt(abs(mu)), sqrt(clamp(height / (TOP - GROUND), 0.0, 1.0)));
}

/** 由表上的位置換回方向（x）與圓心距離（y） */
vec2 readTableUv(vec2 uv) {
  float side = uv.x * 2.0 - 1.0;
  return vec2(side * abs(side), GROUND + uv.y * uv.y * (TOP - GROUND));
}`;

/** 某種大氣的成分與兩張表的座標換算 */
export const getAtmosphere = (air = EARTH_AIR) => COMMON + air + TABLES;

/** 由某個高度往某個方向，陽光穿過大氣後剩下多少 */
export const getTransmittanceFragment = (air?: string) => `#version 300 es
precision highp float;
${getAtmosphere(air)}
in vec2 vPosition;
out vec4 color;
void main() {
  vec2 entry = readTableUv(vPosition * 0.5 + 0.5);
  float mu = entry.x, r = entry.y;
  // 被地球擋住的方向是 0
  if (mu < 0.0 && getDistance(r, mu, GROUND, true) > 0.0) { color = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float total = getDistance(r, mu, TOP, false);
  vec3 depth = vec3(0.0);
  for (float i = 0.0; i < 40.0; i++) {
    float t = (i + 0.5) / 40.0 * total;
    float height = sqrt(r * r + t * t + 2.0 * r * t * mu) - GROUND;
    vec3 rayleigh, extinction;
    vec3 mie;
    getMedium(height, rayleigh, mie, extinction);
    depth += extinction * total / 40.0;
  }
  color = vec4(exp(-depth), 1.0);
}`;

/** 光在大氣裡散射兩次以上的部分 */
export const getScatteringFragment = (air?: string) => `#version 300 es
precision highp float;
${getAtmosphere(air)}
uniform sampler2D uTransmittance;
in vec2 vPosition;
out vec4 color;
void main() {
  vec2 entry = readTableUv(vPosition * 0.5 + 0.5);
  float sunMu = entry.x, r = max(entry.y, GROUND + 0.00001);
  vec3 sun = vec3(sqrt(max(0.0, 1.0 - sunMu * sunMu)), 0.0, sunMu);
  vec3 second = vec3(0.0), again = vec3(0.0);
  const float SIDE = 8.0;
  for (float i = 0.0; i < SIDE; i++) for (float j = 0.0; j < SIDE; j++) {
    float mu = 1.0 - 2.0 * (i + 0.5) / SIDE;
    float around = 2.0 * PI * (j + 0.5) / SIDE;
    vec3 ray = vec3(sqrt(1.0 - mu * mu) * vec2(cos(around), sin(around)), mu);
    float ground = mu < 0.0 ? getDistance(r, mu, GROUND, true) : -1.0;
    float total = ground > 0.0 ? ground : getDistance(r, mu, TOP, false);
    vec3 through = vec3(1.0);
    for (float step = 0.0; step < 20.0; step++) {
      float t = (step + 0.5) / 20.0 * total;
      vec3 place = vec3(0.0, 0.0, r) + ray * t;
      float radius = length(place);
      vec3 rayleigh, extinction;
      vec3 mie;
      getMedium(radius - GROUND, rayleigh, mie, extinction);
      vec3 pass = exp(-extinction * total / 20.0);
      vec3 scattered = (rayleigh + mie) * (1.0 - pass) / extinction;
      vec3 light = texture(uTransmittance, getTableUv(radius - GROUND, dot(place, sun) / radius)).rgb;
      second += through * scattered * light / (4.0 * PI);
      again += through * scattered;
      through *= pass;
    }
    if (ground > 0.0) {
      vec3 up = (vec3(0.0, 0.0, r) + ray * ground) / GROUND;
      second += through * texture(uTransmittance, getTableUv(0.0, dot(up, sun))).rgb * max(0.0, dot(up, sun)) * ALBEDO / PI;
    }
  }
  color = vec4(second / (SIDE * SIDE) / (1.0 - again / (SIDE * SIDE)), 1.0);
}`;

/** 天空表的座標：橫軸是離太陽的方位，縱軸是仰角；越靠近地平線越細 */
export const SKY_TABLE = `
vec2 getSkyUv(vec3 ray, vec2 sunHeading) {
  float altitude = asin(clamp(ray.z, -1.0, 1.0));
  float away = acos(clamp(dot(normalize(ray.xy + 1e-6), sunHeading), -1.0, 1.0));
  return vec2(sqrt(away / PI), 0.5 + 0.5 * sign(altitude) * sqrt(abs(altitude) / (0.5 * PI)));
}`;

/** 太陽在某個高度時，整片天空的亮度（太陽照度為 1，乘上曝光） */
export const getSkyFragment = (air?: string) => `#version 300 es
precision highp float;
${getAtmosphere(air)}
uniform sampler2D uTransmittance, uScattering;
// 太陽的仰角（弧度）；uGain 是曝光，先乘上才不會小到存不下
uniform float uSun, uGain;
in vec2 vPosition;
out vec4 color;
const float STEPS = 40.0;
// 觀看的高度：海邊，海拔約 20 公尺
const float EYE = 0.00002;

void main() {
  vec2 uv = vPosition * 0.5 + 0.5;
  float away = uv.x * uv.x * PI;
  float signedAltitude = uv.y * 2.0 - 1.0;
  // 地平線以下沿用地平線的顏色，海面另外畫
  float altitude = max(0.0, sign(signedAltitude) * signedAltitude * signedAltitude * 0.5 * PI);
  vec3 ray = vec3(cos(altitude) * cos(away), cos(altitude) * sin(away), sin(altitude));
  vec3 sun = vec3(cos(uSun), 0.0, sin(uSun));
  float cosine = dot(ray, sun);
  float rayleighPhase = 3.0 / (16.0 * PI) * (1.0 + cosine * cosine);
  vec3 miePhase = getDustPhase(cosine);

  float r = GROUND + EYE;
  float total = getDistance(r, ray.z, TOP, false);
  vec3 light = vec3(0.0), through = vec3(1.0);
  float before = 0.0;
  for (float i = 0.0; i < STEPS; i++) {
    // 近處的空氣較濃，步伐較小
    float next = pow((i + 1.0) / STEPS, 2.0) * total;
    float t = mix(before, next, 0.5), size = next - before;
    before = next;
    vec3 place = vec3(0.0, 0.0, r) + ray * t;
    float radius = length(place), height = radius - GROUND;
    vec3 rayleigh, extinction;
    vec3 mie;
    getMedium(height, rayleigh, mie, extinction);
    vec3 pass = exp(-extinction * size);
    vec2 table = getTableUv(height, dot(place, sun) / radius);
    vec3 direct = texture(uTransmittance, table).rgb;
    vec3 many = texture(uScattering, table).rgb;
    vec3 source = (rayleigh * rayleighPhase + mie * miePhase) * direct + (rayleigh + mie) * many;
    light += through * source * (1.0 - pass) / extinction;
    through *= pass;
  }
  color = vec4(light * uGain, 1.0);
}`;

/** 太陽、雲與天空；朝某個方向看到的亮度用 getOpenSky 或 getClearSky（沒有雲）算，再由 getTone 換成螢幕的顏色 */
export const SKY_LIGHT = `
${getAtmosphere()}
${SKY_TABLE}
uniform sampler2D uSky, uTransmittance, uScattering;
// uTime 讓雲飄動，uGain 是曝光，uPixel 是一個像素的角度（弧度）
uniform float uTime, uGain, uPixel;
// 天黑的程度，0 至 1；天黑後雲漸漸散開，才看得到星星
uniform float uNight;
// 太陽的方向（東、北、天頂）、視半徑（弧度）與上下壓扁的比例
uniform vec3 uSunRay;
uniform float uRadius, uFlatten;

const float DISC = 1.0 / (PI * 0.00465 * 0.00465);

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

float fbm(vec2 p, int octaves) {
  float sum = 0.0, size = 0.5;
  for (int i = 0; i < octaves; i++) {
    sum += size * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    size *= 0.5;
  }
  return sum;
}

vec3 getSky(vec3 ray) {
  vec2 heading = normalize(uSunRay.xy + 1e-6);
  return texture(uSky, getSkyUv(ray, heading)).rgb;
}

/** 陽光由某個高度（千公里）往某個方向穿過大氣 */
vec3 getPass(float height, float mu) {
  return texture(uTransmittance, getTableUv(height, mu)).rgb;
}

// 雲的濃度；p 的單位是公里
float getHighCloud(vec2 p) {
  p += uTime * vec2(0.05, 0.02);
  vec2 bent = p + 9.0 * vec2(fbm(p / 52.0, 2), fbm(p / 52.0 + 5.0, 2));
  vec2 along = mat2(0.92, 0.39, -0.39, 0.92) * bent;
  float streak = 0.62 * fbm(along * vec2(0.016, 0.075), 5) + 0.38 * fbm(along * vec2(0.07, 0.42) + 9.0, 4);
  float cover = smoothstep(0.30, 0.66, fbm(p / 80.0 + 3.0, 3));
  return smoothstep(0.40, 0.72, streak) * cover;
}

float getLowCloud(vec2 p) {
  p += uTime * vec2(0.035, 0.012);
  float cover = smoothstep(0.34, 0.60, fbm(p / 26.0 + 2.0, 4));
  if (cover <= 0.0) return 0.0;
  vec2 bent = p + 1.6 * vec2(noise(p / 3.1), noise(p / 3.1 + 4.0));
  // 一排排的小雲塊，中間露出天空
  float cells = 0.62 * fbm(bent * vec2(0.62, 0.34), 4) + 0.38 * fbm(bent * 2.3 + 2.0, 3);
  return smoothstep(0.62 - 0.30 * cover, 0.80 - 0.18 * cover, cells) * cover;
}

/** 把一層雲疊在天空上；height 是千公里 */
vec3 addCloud(vec3 sky, vec3 ray, float height, bool isHigh, inout float cover) {
  float r = GROUND + 0.00002;
  float along = getDistance(r, ray.z, GROUND + height, false);
  vec3 up = (vec3(0.0, 0.0, r) + ray * along) / (GROUND + height);
  vec2 p = ray.xy * along * 1000.0;
  float density = isHigh ? getHighCloud(p) : getLowCloud(p);
  density *= smoothstep(0.0, 0.05, ray.z) * (1.0 - 0.9 * uNight);
  if (density <= 0.002) return sky;

  float sunMu = dot(up, uSunRay);
  // 往太陽的方向再取一次，靠太陽的那一側較亮
  vec2 toward = normalize(uSunRay.xy + 1e-6) * (isHigh ? 3.0 : 1.1);
  float shade = isHigh ? getHighCloud(p + toward) : getLowCloud(p + toward);
  float depth = isHigh ? 0.9 : 2.6;
  float cosine = dot(ray, uSunRay);
  float phase = mix(0.11, 0.9 * pow(max(0.0, 1.0 + 0.36 - 1.2 * cosine), -1.5) * 0.64 / (4.0 * PI) * 1.1, 0.55);
  vec3 direct = getPass(height, sunMu) * phase * exp(-shade * depth);
  vec3 ambient = texture(uScattering, getTableUv(height, sunMu)).rgb * 1.3;
  vec3 light = (direct + ambient) * uGain;
  // 雲到眼前的空氣也會吸收與散射
  vec3 air = clamp(getPass(0.00002, ray.z) / max(getPass(height, dot(up, ray)), 1e-4), 0.0, 1.0);
  float alpha = 1.0 - exp(-density * depth);
  cover = max(cover, alpha);
  return mix(sky, sky * (1.0 - air) + light * air, alpha);
}

vec3 getClouds(vec3 sky, vec3 ray, inout float cover) {
  sky = addCloud(sky, ray, 0.0085, true, cover);
  return addCloud(sky, ray, 0.0035, false, cover);
}

/** 地平線以上某個方向的天空與太陽，沒有雲 */
vec3 getClearSky(vec3 ray) {
  vec3 sky = getSky(vec3(ray.xy, max(ray.z, 0.0)));
  // 太陽：邊緣較暗；貼近地平線時被折射壓扁
  vec3 side = normalize(vec3(-uSunRay.y, uSunRay.x, 0.0));
  vec2 off = vec2(dot(ray, side), dot(ray, cross(uSunRay, side)) / uFlatten);
  float away = atan(length(off), dot(ray, uSunRay)) / uRadius;
  vec3 pass = getPass(0.00002, max(ray.z, 0.0));
  if (away < 1.3) {
    float limb = sqrt(max(0.0, 1.0 - away * away));
    float disc = 1.0 - smoothstep(1.0 - uPixel / uRadius, 1.0 + uPixel / uRadius, away);
    sky += pass * DISC * (0.4 + 0.6 * limb) * disc * uGain;
  }
  // 鏡頭與眼睛裡的光暈
  sky += getPass(0.00002, max(uSunRay.z, 0.0)) * smoothstep(-0.008, 0.002, uSunRay.z)
       * uGain * (1.6 / (1.0 + pow(away / 2.2, 2.4)) + 0.10 * exp(-away / 26.0));
  return sky;
}

/** 同上，再加上雲；cover 是雲蓋住星星的程度 */
vec3 getOpenSky(vec3 ray, inout float cover) {
  return getClouds(getClearSky(ray), normalize(vec3(ray.xy, max(ray.z, 0.0))), cover);
}

// 大氣是用 610、550、460 奈米三個波長算的，換成螢幕的三原色
const mat3 TO_SCREEN = mat3(1.084, -0.012, -0.020, -0.096, 1.075, -0.126, 0.012, -0.065, 1.147);

/** 壓到螢幕顯示得出的範圍 */
vec3 getTone(vec3 light) {
  // 稍微偏洋紅，黃與藍交界的天空才不會發綠
  light = max(TO_SCREEN * light * vec3(1.05, 0.93, 1.06), 0.0);
  // 壓到 0 至 1：依最亮的顏色一起壓，晚霞才不會偏黃；非常亮的地方才轉白
  float peak = max(light.r, max(light.g, light.b)) + 1e-6;
  vec3 kept = light / peak * (1.0 - exp(-peak));
  kept = mix(kept, vec3(1.0), pow(1.0 - exp(-peak * 0.16), 2.0));
  vec3 shown = pow(mix(kept, 1.0 - exp(-light), 0.25), vec3(1.0 / 2.2));
  // 和照片一樣，對比與色彩都比肉眼看到的濃一點
  shown = mix(shown, shown * shown * (3.0 - 2.0 * shown), 0.5);
  return clamp(mix(vec3(dot(shown, vec3(0.3, 0.55, 0.15))), shown, 1.2), 0.0, 1.0);
}`;
