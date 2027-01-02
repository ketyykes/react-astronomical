import { getAtmosphere, SKY_TABLE } from "@/lib/live-sky/atmosphere-shaders";
import { NOISE, SHADE } from "@/lib/live-surface/surface-shaders";

/**
 * 火星的大氣：空氣很稀薄，天空的顏色幾乎都來自塵埃，所以只算塵埃。三個顏色是紅、綠、藍。
 * 塵埃吸收的藍光較多，天空是黃褐色；藍光又較集中在原來的方向，所以太陽四周泛藍。數字是近似值
 */
export const MARS_AIR = `
const float GROUND = 3.390;
const float TOP = 3.490;
// 正上方的塵埃擋住約四成的陽光，是沒有沙塵暴時的樣子
const float DUST = 50.0;
const vec3 KEPT = vec3(0.975, 0.905, 0.765);
const vec3 ALBEDO = vec3(0.32, 0.17, 0.08);

void getMedium(float height, out vec3 rayleigh, out vec3 mie, out vec3 extinction) {
  float dust = DUST * exp(-height * 1000.0 / 11.0);
  rayleigh = vec3(0.0);
  mie = KEPT * dust;
  extinction = vec3(dust);
}

/** 散射的光有多集中在原來的方向 */
vec3 getLobe(vec3 g, float cosine) {
  return (1.0 - g * g) / (4.0 * PI * pow(1.0 + g * g - 2.0 * g * cosine, vec3(1.5)));
}

vec3 getDustPhase(float cosine) {
  return mix(getLobe(vec3(0.35, 0.33, 0.30), cosine), getLobe(vec3(0.70, 0.775, 0.825), cosine), vec3(0.50, 0.57, 0.62));
}`;

const LIGHT = `
${getAtmosphere(MARS_AIR)}
${SKY_TABLE}
uniform sampler2D uSky, uTransmittance;
// 太陽的方向（東、北、上）、視半徑（弧度）與曝光
uniform vec3 uSun;
uniform float uRadius, uGain;

vec3 getSky(vec3 ray) {
  return texture(uSky, getSkyUv(ray, normalize(uSun.xy + 1e-6))).rgb;
}

vec3 getPass(float mu) {
  return texture(uTransmittance, getTableUv(0.00002, mu)).rgb;
}

/** 壓到螢幕顯示得出的範圍；依最亮的顏色一起壓，顏色才不會變 */
vec3 getTone(vec3 light) {
  float peak = max(light.r, max(light.g, light.b)) + 1e-6;
  vec3 kept = light / peak * (1.0 - exp(-peak));
  kept = mix(kept, vec3(1.0), pow(1.0 - exp(-peak * 0.10), 2.0));
  return pow(mix(kept, 1.0 - exp(-light), 0.18), vec3(1.0 / 2.2));
}`;

/** 天空、太陽與地球這顆星；畫在星空上，光直接加上去 */
export const SKY_FRAGMENT = `#version 300 es
precision highp float;
${LIGHT}
uniform mat3 uAxes;
uniform vec2 uUnit;
uniform float uFocal, uRatio;
// 地球的方向與看得到的程度
uniform vec3 uEarth;
uniform float uEarthLevel;
in vec2 vPosition;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 ray = normalize(uAxes * vec3(vPosition / uUnit, -uFocal));
  vec3 light = getSky(vec3(ray.xy, max(ray.z, 0.0)));
  float away = atan(length(cross(ray, uSun)), dot(ray, uSun)) / uRadius;
  float pixel = 1.0 / (uFocal * uRatio * uRadius);
  if (away < 1.0 + pixel && ray.z > -0.02) {
    float limb = sqrt(max(0.0, 1.0 - away * away));
    float disc = 1.0 - smoothstep(1.0 - pixel, 1.0 + pixel, away);
    light += getPass(max(ray.z, 0.0)) / (PI * uRadius * uRadius) * (0.4 + 0.6 * limb) * disc * uGain;
  }
  // 鏡頭與眼睛裡的光暈
  light += getPass(max(uSun.z, 0.0)) * smoothstep(-0.008, 0.002, uSun.z) * uGain * 14.0 / (1.0 + pow(away / 2.6, 2.3));
  vec3 shown = getTone(light);
  // 地球：一顆略帶藍色的亮星
  float off = atan(length(cross(ray, uEarth)), dot(ray, uEarth)) * uFocal;
  shown += vec3(0.80, 0.90, 1.0) * uEarthLevel * (1.3 * exp(-off * off / 2.2) + 0.22 * exp(-off / 3.5));
  // 加上極小的雜訊，漸層才不會一階一階的
  color = vec4(shown + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 0.0);
}`;

/** 地面：由太陽與整片天空照亮，遠處融進那個方向的天空 */
export const GROUND_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vSpot, vNormal, vShadow;
${LIGHT}
uniform vec3 uEye;
uniform sampler2DShadow uShadow;
out vec4 color;
const vec3 DARK = vec3(0.17, 0.070, 0.030);
const vec3 BRIGHT = vec3(0.42, 0.205, 0.095);
${NOISE}
${SHADE}

float getGrain(vec3 p, float pixel) {
  float sum = (noise(p * 1.7) - 0.5) * 0.30;
  sum += (noise(p * 6.3) - 0.5) * 0.13 * (1.0 - smoothstep(0.03, 0.12, pixel));
  sum += (noise(p * 21.0) - 0.5) * 0.05 * (1.0 - smoothstep(0.01, 0.04, pixel));
  return sum + (noise(p * 71.0) - 0.5) * 0.018 * (1.0 - smoothstep(0.003, 0.012, pixel));
}

void main() {
  vec3 normal = normalize(vNormal);
  float away = distance(vSpot, uEye);
  float pixel = max(length(dFdx(vSpot)), length(dFdy(vSpot)));
  float reach = max(0.004, pixel * 0.7);
  float grain = getGrain(vSpot, pixel);
  vec3 slope = vec3(
    getGrain(vSpot + vec3(reach, 0.0, 0.0), pixel),
    getGrain(vSpot + vec3(0.0, reach, 0.0), pixel),
    getGrain(vSpot + vec3(0.0, 0.0, reach), pixel)) - grain;
  vec3 rough = normalize(normal - slope / reach * 0.55 * (1.0 - smoothstep(0.1, 1.2, pixel)));
  float broad = noise(vSpot * 0.16) * 0.5 + noise(vSpot * 0.03) * 0.5;
  vec3 albedo = mix(DARK, BRIGHT, clamp(broad + grain * 1.5, 0.0, 1.0));

  float lit = max(0.0, dot(rough, uSun)) * smoothstep(-0.05, 0.12, dot(normal, uSun)) * getShade();
  vec3 direct = getPass(max(uSun.z, 0.0)) * smoothstep(-uRadius, uRadius, uSun.z) * lit / PI;
  // 天空照下來的光：側面、朝太陽與背著太陽的三塊，依地面的傾斜加減
  vec2 toward = normalize(uSun.xy + 1e-6);
  float facing = dot(rough.xy, toward);
  vec3 across = getSky(normalize(vec3(-toward.y, toward.x, 0.8)));
  vec3 near = getSky(normalize(vec3(toward, 0.55)));
  vec3 behind = getSky(normalize(vec3(-toward, 0.55)));
  vec3 ambient = across * 0.45 + near * (0.28 + 0.4 * facing) + behind * (0.27 - 0.25 * facing);
  vec3 light = albedo * (direct * uGain + max(ambient, 0.0) + vec3(0.010, 0.010, 0.012));

  // 塵埃每公里擋住百分之五的光
  vec3 ray = (vSpot - uEye) / away;
  vec3 distant = getSky(normalize(vec3(ray.xy, 0.01)));
  light = mix(distant, light, exp(-away * DUST * 1e-6));
  color = vec4(getTone(light), 1.0);
}`;
