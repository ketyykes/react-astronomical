// 從太空看地球的著色，太空站頁的地球與日食地圖共用。
// uAxes 的三欄依序是畫面右方、上方與朝向觀察者的方向（隨地球轉動的座標）
export const EARTH_SURFACE = `precision highp float;
uniform sampler2D uDay, uNight;
uniform mat3 uAxes;
// 太陽的方向，以及太陽與觀察者的中間（反光的方向）
uniform vec3 uSun, uHalfway;
// 地球半徑是幾個像素；圓盤中央一個像素是日間貼圖的幾個點；夜間貼圖較大，要多縮幾層
uniform float uPixels, uTexels, uNightLevel;
const float PI = 3.14159265;
const vec3 AIR = vec3(0.22, 0.5, 1.0);

// 地球邊緣外的一圈大氣，只有照到太陽的那一側亮；晨昏的方向偏橘
vec3 getHalo(float radius, float limb) {
  float height = radius - 1.0;
  vec3 dusk = vec3(1.0, 0.45, 0.18) * exp(-limb * limb * 60.0) * 0.22;
  vec3 halo = (AIR * smoothstep(-0.28, 0.4, limb) + dusk) * (0.75 * exp(-height * 42.0) + 0.12 * exp(-height * 11.0));
  halo += AIR * 0.05 * exp(-height * 60.0);
  return pow(halo * smoothstep(0.4, 0.2, height), vec3(0.625));
}

// 貼圖的每一列都縮到極點，愈近極點愈窄；那裡沿著緯線多取幾點平均，海冰才不會像放射狀的尖刺
vec3 getGround(vec2 uv, float level, float across) {
  if (across > 0.34) return textureLod(uDay, uv, level).rgb;
  float spread = min(1.0, exp2(level) / float(textureSize(uDay, 0).x) / max(across, 1e-3));
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 8; i++) sum += textureLod(uDay, uv + vec2((float(i) - 3.5) / 8.0 * spread, 0.0), level).rgb;
  return sum / 8.0;
}

// sunlight 是沒被月亮遮住的陽光（0–1）
vec3 getSurface(vec2 disc, float sunlight) {
  float depth = sqrt(max(0.0, 1.0 - dot(disc, disc)));
  vec3 normal = uAxes * vec3(disc, depth);
  vec2 uv = vec2(0.5 + atan(normal.y, normal.x) / (2.0 * PI), 0.5 - asin(clamp(normal.z, -1.0, 1.0)) / PI);
  // 接縫處的導數會突然變大，因此自己算要用哪一層；只取最接近的一層，沒有顯示卡時快一倍以上，看不出差別
  float level = log2(max(1.0, uTexels / mix(0.45, 1.0, depth))) + 0.5;
  level += 3.0 * smoothstep(0.94, 1.0, abs(normal.z));
  vec3 ground = getGround(uv, floor(level), length(normal.xy));
  ground *= ground;
  float ocean = smoothstep(0.03, 0.09, ground.b - max(ground.r, ground.g));
  float height = dot(normal, uSun);
  // 斜著看時大氣較厚
  float slant = 1.0 - depth;
  float haze = slant * slant * slant;
  float airLight = smoothstep(-0.2, 0.35, height) * sunlight;
  vec3 surface = AIR * haze * 0.05;

  if (height > -0.02) {
    // 原圖的海是單一的亮藍色，壓暗才像從太空看到的樣子
    vec3 albedo = mix(ground * 1.1, vec3(0.004, 0.019, 0.055), ocean);
    vec3 tint = mix(vec3(1.0, 0.55, 0.32), vec3(1.0, 0.98, 0.95), smoothstep(0.0, 0.3, height));
    float day = smoothstep(-0.02, 0.2, height) * (0.25 + 0.95 * max(0.0, height));
    // 海面反射的陽光
    float mirror = max(0.0, dot(normal, uHalfway));
    float glint = (0.05 * pow(mirror, 70.0) + 0.5 * pow(mirror, 900.0)) * smoothstep(0.0, 0.15, height);
    surface += tint * sunlight * (albedo * day * 1.5 + glint * ocean);
  }
  if (height < 0.04) {
    // 夜側：城市燈光，陸地留一點微光看得出輪廓
    float city = textureLod(uNight, uv, floor(level + uNightLevel)).r;
    float night = 1.0 - smoothstep(-0.16, 0.04, height);
    surface += night * (vec3(1.0, 0.72, 0.36) * max(0.0, city * city - 0.02) * 3.6
      + vec3(0.32, 0.5, 1.0) * mix(ground.g * 0.1 + 0.012, 0.0095, ocean));
  }
  return mix(surface, AIR * 0.75, haze * 0.7 * airLight) + AIR * 0.03 * airLight;
}`;
