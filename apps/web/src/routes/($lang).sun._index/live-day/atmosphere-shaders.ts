// 大氣散射的作法與係數取自 Hillaire 2020〈A Scalable and Production Ready Sky and Atmosphere Rendering Technique〉：
// 先算好穿透率與多次散射的表，再由太陽的高度算出整片天空。長度單位是千公里。
// 論文的係數是給螢幕三原色用的，曙暮光會偏紫；這裡改用 610、550、460 奈米三個波長的值，最後再換成螢幕的顏色

export const SCREEN_VERTEX = `#version 300 es
out vec2 vPosition;
void main() {
  vPosition = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(vPosition, 0.0, 1.0);
}`;

/** 大氣的成分與兩張表的座標換算 */
export const ATMOSPHERE = `
const float PI = 3.14159265;
const float GROUND = 6.360;
const float TOP = 6.460;
const vec3 RAYLEIGH = vec3(8.96, 13.56, 27.7);
// 空氣裡的微粒：短波長散射得多一些（Ångström 指數 1.3）
const vec3 MIE = vec3(4.4, 5.0, 6.3);
const vec3 MIE_ABSORPTION = vec3(0.8, 1.0, 1.3);
const vec3 OZONE = vec3(2.5, 1.88, 0.19);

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

/** 由某個高度往某個方向，陽光穿過大氣後剩下多少 */
export const TRANSMITTANCE_FRAGMENT = `#version 300 es
precision highp float;
${ATMOSPHERE}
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
export const SCATTERING_FRAGMENT = `#version 300 es
precision highp float;
${ATMOSPHERE}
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
      // 地面反照率取 0.1，以海面為主
      second += through * texture(uTransmittance, getTableUv(0.0, dot(up, sun))).rgb * max(0.0, dot(up, sun)) * 0.1 / PI;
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
export const SKY_FRAGMENT = `#version 300 es
precision highp float;
${ATMOSPHERE}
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
  const float G = 0.8;
  float miePhase = 3.0 / (8.0 * PI) * (1.0 - G * G) * (1.0 + cosine * cosine)
                 / ((2.0 + G * G) * pow(1.0 + G * G - 2.0 * G * cosine, 1.5));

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
