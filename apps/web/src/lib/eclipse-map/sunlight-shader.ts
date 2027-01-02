import { type BesselianElements, type Moment, POLAR_RATIO } from "@/lib/eclipse-map/besselian";

/** 地面某處看到的太陽被遮住多少，公式和 besselian.ts 相同；normal 是隨地球轉動的座標。日食頁與專頁的地圖共用 */
export const ECLIPSE_SUNLIGHT = `// 月影軸線在基本平面上的位置、半影與本影的半徑
uniform vec4 uShadow;
// 軸線方向的赤緯（正弦、餘弦）與格林威治時角
uniform vec3 uAxis;
// 兩個影錐的半頂角正切、地球扁率
uniform vec3 uCone;
// 影子加深一點才看得出範圍，仍是遮得越多越暗
const float SHADOW_CONTRAST = 1.7;

// 太陽圓盤沒被遮住的面積比例
float getVisibleSun(vec3 normal) {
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

float getSunlight(vec3 normal) {
  return pow(getVisibleSun(normal), SHADOW_CONTRAST);
}`;

/** 設定某一刻的月影；要先選用那個著色器 */
export function setShadow(
  gl: WebGL2RenderingContext,
  uniforms: Record<"uShadow" | "uAxis" | "uCone", WebGLUniformLocation | null>,
  { tanF1, tanF2 }: BesselianElements,
  { x, y, l1, l2, sinD, cosD, mu }: Moment,
) {
  gl.uniform4f(uniforms.uShadow, x, y, l1, l2);
  gl.uniform3f(uniforms.uAxis, sinD, cosD, mu);
  gl.uniform3f(uniforms.uCone, tanF1, tanF2, POLAR_RATIO);
}

/** 月影的軸線指向太陽，直射點就在軸線方向的地點（隨地球轉動的座標） */
export const getSunVector = ({ sinD, cosD, mu }: Moment): [number, number, number] => [
  cosD * Math.cos(mu),
  -cosD * Math.sin(mu),
  sinD,
];
