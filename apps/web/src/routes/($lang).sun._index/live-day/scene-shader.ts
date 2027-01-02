import { SKY_LIGHT } from "@/lib/live-sky/atmosphere-shaders";

/** 合成：天空、太陽、雲與海面；輸出的不透明度是蓋住星星的程度 */
export const SCENE_FRAGMENT = `#version 300 es
precision highp float;
${SKY_LIGHT}
// 三欄是畫面右方、上方與背後（東、北、天頂）；uCenter 是看的方向在畫面上的位置，uUnit 是一個 CSS 像素的大小
uniform mat3 uAxes;
uniform vec2 uCenter, uUnit;
uniform float uFocal;
in vec2 vPosition;
out vec4 color;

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
    light = getOpenSky(ray, cover);
  }
  if (edge < 1.0) {
    vec3 sea = getSea(ray);
    light = mix(sea, light, edge);
    cover = mix(1.0, cover, edge);
  }
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  vec3 shown = getTone(light);
  float glow = dot(shown, vec3(0.3, 0.5, 0.2));
  color = vec4(shown + grain, clamp(max(cover, glow * 1.25), 0.0, 1.0));
}`;
