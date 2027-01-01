import { EARTH_SURFACE } from "@/lib/webgl/earth-surface";

/** 位置的單位是地球半徑；地圖放大時只畫看得到的部分 */
export const MAP_VERTEX = `#version 300 es
uniform vec4 uView;
out vec2 vPosition;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vPosition = uView.xy + corner * uView.zw;
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

/** 每個像素都算出那裡的太陽被遮住多少，公式和 besselian.ts 相同 */
export const MAP_FRAGMENT = `#version 300 es
${EARTH_SURFACE}
// 月影軸線在基本平面上的位置、半影與本影的半徑
uniform vec4 uShadow;
// 軸線方向的赤緯（正弦、餘弦）與格林威治時角
uniform vec3 uAxis;
// 兩個影錐的半頂角正切、地球扁率
uniform vec3 uCone;
// 光暈到畫布邊緣前淡出
const float RIM = 1.06;
// 影子加深一點才看得出範圍，仍是遮得越多越暗
const float SHADOW_CONTRAST = 1.7;
in vec2 vPosition;
out vec4 color;

// 太陽圓盤沒被遮住的面積比例
float getSunlight(vec3 normal) {
  // 大地緯度換算為地心座標
  float cosLatitude = length(normal.xy);
  float scale = 1.0 / length(vec2(cosLatitude, uCone.z * normal.z));
  float toAxis = cosLatitude * scale;
  float toEquator = normal.z * scale * uCone.z * uCone.z;
  float hour = uAxis.z + atan(normal.y, normal.x);
  vec2 away = uShadow.xy - vec2(toAxis * sin(hour), toEquator * uAxis.y - toAxis * uAxis.x * cos(hour));
  float zeta = toEquator * uAxis.x + toAxis * uAxis.y * cos(hour);
  float separation = length(away);
  float penumbra = uShadow.z - zeta * uCone.x;
  float umbra = uShadow.w - zeta * uCone.y;
  if (separation >= penumbra) return 1.0;
  float sun = 0.5 * (penumbra + umbra), moon = 0.5 * (penumbra - umbra);
  if (separation <= abs(umbra)) return 1.0 - min(1.0, moon * moon / (sun * sun));
  float chord = (sun * sun - moon * moon + separation * separation) / (2.0 * separation);
  float overlap = sun * sun * acos(clamp(chord / sun, -1.0, 1.0))
    + moon * moon * acos(clamp((separation - chord) / moon, -1.0, 1.0))
    - separation * sqrt(max(0.0, sun * sun - chord * chord));
  return 1.0 - overlap / (PI * sun * sun);
}

void main() {
  float radius = length(vPosition);
  float edge = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  vec3 light = vec3(0.0);
  float alpha = edge;
  if (edge > 0.0) {
    vec2 disc = vPosition / max(1.0, radius);
    vec3 normal = uAxes * vec3(disc, sqrt(max(0.0, 1.0 - dot(disc, disc))));
    // 調暗一點，亮色的線條在沙漠與冰上才看得清楚
    light = sqrt(min(getSurface(disc, pow(getSunlight(normal), SHADOW_CONTRAST)) * 0.7, 1.0)) * edge;
  }
  if (edge < 1.0) {
    vec3 halo = getHalo(max(1.0, radius), dot(uAxes * vec3(vPosition / radius, 0.0), uSun));
    halo *= smoothstep(RIM, 1.0, radius) * (1.0 - edge);
    light += halo;
    alpha = max(alpha, max(halo.r, max(halo.g, halo.b)));
  }
  color = vec4(light, alpha);
}`;
