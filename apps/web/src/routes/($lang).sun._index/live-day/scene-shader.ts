import { ATMOSPHERE, SKY_TABLE } from "./atmosphere-shaders";

/** 合成：天空、太陽、雲與海面；輸出的不透明度是蓋住星星的程度 */
export const SCENE_FRAGMENT = `#version 300 es
precision highp float;
${ATMOSPHERE}
${SKY_TABLE}
uniform sampler2D uSky, uTransmittance, uScattering;
// 三欄是畫面右方、上方與背後（東、北、天頂）；uCenter 是看的方向在畫面上的位置，uUnit 是一個 CSS 像素的大小
uniform mat3 uAxes;
uniform vec2 uCenter, uUnit;
uniform float uFocal, uTime, uGain, uPixel;
// 天黑的程度，0 至 1；天黑後雲漸漸散開，才看得到星星
uniform float uNight;
// 太陽的方向、視半徑（弧度）與上下壓扁的比例
uniform vec3 uSunRay;
uniform float uRadius, uFlatten;
in vec2 vPosition;
out vec4 color;

const float DISC = 1.0 / (PI * 0.00465 * 0.00465);

// 大氣是用 610、550、460 奈米三個波長算的，換成螢幕的三原色
const mat3 TO_SCREEN = mat3(1.084, -0.012, -0.020, -0.096, 1.075, -0.126, 0.012, -0.065, 1.147);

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

// 海浪的斜度；每一組波的方向與大小不同，遠處看不清楚的細波改算在粗糙度裡
vec2 getSlope(vec2 p, float footprint, out float rough) {
  vec2 slope = vec2(0.0);
  rough = 0.0;
  float size = 11.0, strength = 0.055;
  float angle = 0.4;
  for (int i = 0; i < 7; i++) {
    vec2 heading = vec2(cos(angle), sin(angle));
    vec2 q = p / size + heading * uTime * 0.55 / sqrt(size);
    q = vec2(dot(q, heading), dot(q, vec2(-heading.y, heading.x)) * 0.55);
    const float E = 0.12;
    float here = noise(q);
    vec2 change = vec2(noise(q + vec2(E, 0.0)) - here, noise(q + vec2(0.0, E)) - here) / E;
    float visible = 1.0 - smoothstep(0.12, 0.6, footprint / size);
    slope += strength * visible * (heading * change.x + vec2(-heading.y, heading.x) * change.y * 0.55);
    rough += strength * strength * (1.0 - visible) * 0.5;
    size *= 0.56;
    strength *= 1.02;
    angle += 2.1;
  }
  return slope;
}

vec3 getSea(vec3 ray) {
  // 海浪依離海面 9 公尺畫，近處的浪才看得清楚
  float along = 9.0 / max(-ray.z, 0.0009);
  vec2 p = ray.xy * along;
  float footprint = along * uPixel / max(-ray.z, 0.02) * 0.5;
  float rough;
  vec2 slope = getSlope(p, footprint, rough);
  float variance = 0.0022 + rough;
  vec3 normal = normalize(vec3(-slope, 1.0));
  vec3 bounced = reflect(ray, normal);
  // 遠處只看得到浪的正面，倒影取自較高的天空
  bounced.z = abs(bounced.z) + 0.6 * sqrt(variance);
  bounced = normalize(bounced);
  float facing = max(dot(normal, -ray), sqrt(variance) * 0.5);
  float mirror = 0.02 + 0.98 * pow(1.0 - min(facing, 1.0), 5.0);
  float cover = 0.0;
  vec3 above = getClouds(getSky(bounced), bounced, cover);

  vec3 body = (texture(uScattering, getTableUv(0.0, uSunRay.z)).rgb * 4.0
             + getPass(0.0, uSunRay.z) * max(0.0, uSunRay.z)) * vec3(0.0035, 0.014, 0.019) * uGain
            // 星光下的海面
            + vec3(0.002, 0.004, 0.010) * uNight * (0.5 + 6.0 * abs(slope.y));
  // 太陽在海面上的閃光（Cox 與 Munk 的作法）：斜度剛好的浪才會把陽光反射過來
  vec3 middle = normalize(uSunRay - ray);
  vec2 needed = -middle.xy / max(middle.z, 0.02);
  vec2 miss = needed - slope;
  float chance = exp(-dot(miss, miss) / (2.0 * variance)) / (2.0 * PI * variance);
  // 一閃一閃的亮點；遠處的浪擠在一起，改依畫面上的遠近分
  float turn = atan(ray.x * uSunRay.y - ray.y * uSunRay.x, dot(ray.xy, uSunRay.xy));
  vec2 far = vec2(turn * 260.0, log(along) * 34.0);
  float spark = noise(far + vec2(0.0, uTime * 1.1)) * 0.6 + noise(far * 2.7 - vec2(uTime * 0.7, 0.0)) * 0.4;
  chance *= 0.12 + 2.6 * smoothstep(0.48, 0.78, spark);
  float shine = 0.02 + 0.98 * pow(1.0 - max(dot(middle, -ray), 0.0), 5.0);
  vec3 glitter = getPass(0.00001, uSunRay.z) * smoothstep(-0.006, 0.004, uSunRay.z)
               * chance * shine / (4.0 * max(-ray.z, 0.035) * pow(middle.z, 4.0)) * uGain;
  glitter = glitter * 2.4 / (2.4 + max(glitter.r, max(glitter.g, glitter.b)));
  vec3 sea = mix(body, above, mirror) + glitter;
  // 海天交界有一層薄霧
  vec3 level = getSky(normalize(vec3(ray.xy, 0.004)));
  return mix(level, sea, exp(-along / 9000.0) * 0.94 + 0.06);
}

void main() {
  vec3 ray = normalize(uAxes * vec3((vPosition - uCenter) / uUnit, -uFocal));
  float cover = 0.0;
  vec3 light;
  float edge = smoothstep(-uPixel, uPixel, ray.z);
  if (ray.z > -uPixel) {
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
    light = getClouds(sky, normalize(vec3(ray.xy, max(ray.z, 0.0))), cover);
  }
  if (edge < 1.0) {
    vec3 sea = getSea(ray);
    light = mix(sea, light, edge);
    cover = mix(1.0, cover, edge);
  }
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  // 稍微偏洋紅，黃與藍交界的天空才不會發綠
  light = max(TO_SCREEN * light * vec3(1.05, 0.93, 1.06), 0.0);
  // 壓到 0 至 1：依最亮的顏色一起壓，晚霞才不會偏黃；非常亮的地方才轉白
  float peak = max(light.r, max(light.g, light.b)) + 1e-6;
  vec3 kept = light / peak * (1.0 - exp(-peak));
  kept = mix(kept, vec3(1.0), pow(1.0 - exp(-peak * 0.16), 2.0));
  vec3 shown = pow(mix(kept, 1.0 - exp(-light), 0.25), vec3(1.0 / 2.2));
  // 和照片一樣，對比與色彩都比肉眼看到的濃一點
  shown = mix(shown, shown * shown * (3.0 - 2.0 * shown), 0.5);
  shown = clamp(mix(vec3(dot(shown, vec3(0.3, 0.55, 0.15))), shown, 1.2), 0.0, 1.0);
  float glow = dot(shown, vec3(0.3, 0.5, 0.2));
  color = vec4(shown + grain, clamp(max(cover, glow * 1.25), 0.0, 1.0));
}`;
