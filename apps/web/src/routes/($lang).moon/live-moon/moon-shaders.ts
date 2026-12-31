/** 貼圖涵蓋的經度範圍（度），與 scripts/generate-moon-relief.ts 相同 */
const SPAN = 200;
// 坡度圖的亮度換回坡度，與 scripts/generate-moon-relief.ts 的 SLOPE_SCALE 相同
const SLOPE_SCALE = 260;

export const MOON_VERTEX = `#version 300 es
uniform float uExtent, uFlip;
out vec2 vPoint;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  gl_Position = vec4(corner, 0.0, 1.0);
  // 月面的半徑是 1，x 向東經、y 向北；南半球上下左右都相反
  vPoint = corner * uExtent * uFlip;
}`;

export const MOON_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uSurface, uRelief;
// 月面正中央與太陽直射點（弧度）
uniform vec2 uCenter;
uniform float uSun, uLit, uPixels, uExtent;
in vec2 vPoint;
out vec4 color;

// 深色主題的底色，換算成線性的亮度
const vec3 SKY = vec3(0.0005, 0.0015, 0.0078);

vec2 getUv(float longitude, float latitude) {
  return vec2(degrees(longitude) / ${SPAN.toFixed(1)} + 0.5, 0.5 - degrees(latitude) / 180.0);
}

// 往東的坡度，正的是往東升高
float getSlope(float longitude, float latitude) {
  return (texture(uRelief, getUv(longitude, latitude)).r * 255.0 - 128.0) / ${SLOPE_SCALE.toFixed(1)};
}

// 沿著太陽的方向往外找，有沒有更高的地形擋住陽光；明暗交界附近太陽幾乎在正東或正西
float getSunlight(float longitude, float latitude, float sunHeight, float side) {
  float light = 1.0, height = 0.0, spacing = 0.0035;
  float slant = sunHeight / sqrt(1.0 - sunHeight * sunHeight);
  for (int i = 0; i < 14; i++) {
    float start = float(i) * spacing;
    float east = side * (start + 0.5 * spacing) / max(cos(latitude), 0.2);
    height += side * getSlope(longitude + east, latitude) * spacing;
    // 陽光在那裡的高度，加上月面往下彎的部分
    float end = start + spacing;
    float ray = end * slant + 0.5 * end * end;
    light = min(light, 1.0 - smoothstep(-0.0002, 0.0004, height - ray));
  }
  return light;
}

void main() {
  float radius = length(vPoint);
  // 光暈在邊緣前淡到 0，看不出畫布的外框
  float fade = 1.0 - smoothstep(0.9, 1.0, radius / uExtent);
  float glow = uLit * (0.17 * exp(-(radius - 1.0) * 9.0) + 0.06 * exp(-(radius - 1.0) * 2.6)) * fade;
  vec3 halo = vec3(1.0, 0.95, 0.86) * glow;
  // 抖動一點亮度，深色的漸層才不會出現色帶
  float noise = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  float coverage = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  if (coverage <= 0.0) {
    color = vec4(max(halo + noise * step(0.004, glow), 0.0), 0.0);
    return;
  }

  // 半徑為 1 的球面上的點，再轉到月面座標：x 是東經 90 度、y 是北極、z 是正面中央
  // 最邊緣往內收一點，才不會取到背面
  vec2 point = vPoint / max(radius / 0.9985, 1.0);
  float depth = sqrt(max(1.0 - dot(point, point), 0.0));
  vec2 s = sin(uCenter), c = cos(uCenter);
  vec3 position = point.x * vec3(c.x, 0.0, -s.x)
    + point.y * vec3(-s.y * s.x, c.y, -s.y * c.x)
    + depth * vec3(c.y * s.x, s.y, c.y * c.x);
  float latitude = asin(clamp(position.y, -1.0, 1.0));
  float longitude = atan(position.x, position.z);
  float hour = uSun - longitude;

  // 地面隨坡度傾斜後，與陽光的夾角
  float slope = getSlope(longitude, latitude);
  float sunHeight = cos(latitude) * cos(hour);
  float incidence = (sunHeight - slope * sin(hour)) / sqrt(1.0 + slope * slope);
  // 太陽有大小，日出日落時不是一瞬間全亮
  incidence = max(incidence, 0.0) * smoothstep(-0.012, 0.012, sunHeight);
  if (sunHeight > 0.0 && sunHeight < 0.4) {
    incidence *= getSunlight(longitude, latitude, sunHeight, sign(sin(hour)));
  }

  vec3 albedo = pow(texture(uSurface, getUv(longitude, latitude)).rgb, vec3(2.4));
  // 月球表面的反光（Lommel–Seeliger）：滿月時邊緣和中央一樣亮
  float sunlit = 2.0 * incidence / (incidence + max(depth, 0.04));
  // 地球反照的微光，實際上暗得多，這裡調亮了
  vec3 earthlit = vec3(0.62, 0.78, 1.0) * 0.05 * (1.0 - 0.75 * uLit) * (0.35 + 0.65 * depth);
  vec3 light = albedo * (vec3(1.0, 0.97, 0.92) * sunlit * 1.65 + earthlit);
  // 月亮在大氣外面，暗面不會比夜空更暗
  vec3 surface = pow(1.0 - exp(-light * 1.5) + SKY, vec3(1.0 / 2.2));
  // 最邊緣的陽光幾乎貼著地面，算出來會有零星的黑點，不可比旁邊的光暈暗
  surface = max(surface, halo * smoothstep(0.97, 1.0, radius));
  color = vec4(mix(halo, surface + noise, coverage), coverage);
}`;
