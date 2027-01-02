import { SKY_LIGHT } from "@/lib/live-sky/atmosphere-shaders";

/** 天空、太陽與地面；輸出的不透明度是蓋住星星的程度 */
export const DOME_FRAGMENT = `#version 300 es
precision highp float;
${SKY_LIGHT}
// 三欄是畫面右方、上方與背後（東、北、天頂）；uUnit 是一個 CSS 像素的大小
uniform mat3 uAxes;
uniform vec2 uUnit;
uniform float uFocal;
// 月光的強弱，0 至 1
uniform float uMoonlight;
in vec2 vPosition;
out vec4 color;

const float DEGREES = 180.0 / PI;

/** 近處山丘的高度（度），與靜態畫面的 getHills 相同，再加上樹梢 */
float getHill(float a, vec2 heading) {
  float trees = 0.5 * noise(heading * 90.0) + 0.3 * noise(heading * 260.0);
  return 1.9 + 0.9 * sin(5.0 * a) + 0.5 * sin(13.0 * a + 1.0) + 0.2 * sin(31.0 * a) + trees;
}

/** 遠山的高度（度） */
float getMountain(float a, vec2 heading) {
  return 3.6 + 1.3 * sin(3.0 * a + 2.0) + 0.8 * sin(8.0 * a + 0.5) + 0.35 * sin(19.0 * a)
       + 0.5 * noise(heading * 40.0);
}

void main() {
  vec3 ray = normalize(uAxes * vec3(vPosition / uUnit, -uFocal));
  vec3 level = normalize(vec3(ray.xy, 0.004));
  float height = asin(clamp(ray.z, -1.0, 1.0)) * DEGREES;
  vec3 light = getClearSky(ray);
  vec3 shown = getTone(light);
  float cover = clamp(dot(shown, vec3(0.3, 0.5, 0.2)) * 1.25, 0.0, 1.0);
  // 全黑時天空本身仍有一點微光，地平線附近較亮；有月亮時整片天空都變亮
  float low = exp(-max(0.0, ray.z) * 4.5);
  shown += uNight * (vec3(0.012, 0.018, 0.032) * low + uMoonlight * mix(vec3(0.035, 0.055, 0.1), vec3(0.06, 0.085, 0.13), low));

  float pixel = uPixel * DEGREES;
  if (height < 8.0) {
    vec2 heading = normalize(ray.xy + 1e-6);
    float a = atan(heading.x, heading.y);
    // 地面照到的光：太陽直射與整片天空
    vec3 lit = getPass(0.0, uSunRay.z) * max(0.0, uSunRay.z) * uGain / PI + getSky(vec3(0.0, 0.0, 1.0));
    // 眼前的空氣被太陽照亮的程度；太陽低時山只剩剪影
    vec3 haze = getSky(level);
    float air = mix(0.06, 0.45, smoothstep(0.0, 0.25, uSunRay.z));
    vec3 moon = uNight * (0.15 + uMoonlight) * vec3(0.010, 0.014, 0.022);

    vec3 far = getTone(mix(lit * vec3(0.045, 0.06, 0.05), haze, air)) + moon * 1.6;
    float farEdge = smoothstep(-pixel, pixel, getMountain(a, heading) - height);
    shown = mix(shown, far, farEdge);

    // 樹林下方是草地，由近到遠愈來愈看不清楚
    float along = 1.6 / max(-ray.z, 0.004);
    vec2 place = ray.xy * along;
    float detail = exp(-along / 14.0);
    float grass = 0.7 + 0.6 * mix(0.5, fbm(place * 2.3, 4), detail);
    float meadow = smoothstep(0.4, 2.2, -height);
    float leaves = 0.45 + 1.1 * fbm(vec2(a * 260.0, height * 5.0), 3);
    vec3 albedo = mix(vec3(0.030, 0.046, 0.020) * leaves, vec3(0.085, 0.115, 0.045) * grass, meadow);
    vec3 near = getTone(mix(lit * albedo, haze, 0.2 * air * (1.0 - meadow))) + moon * mix(0.5, grass, meadow);
    float edge = smoothstep(-pixel, pixel, getHill(a, heading) - height);
    shown = mix(shown, near, edge);
    cover = max(cover, max(edge, farEdge));
  }
  color = vec4(shown + (hash(gl_FragCoord.xy) - 0.5) / 255.0, cover);
}`;
