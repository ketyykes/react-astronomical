import { ECLIPSE_SUNLIGHT } from "@/lib/eclipse-map/sunlight-shader";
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

/** 每個像素都算出那裡的太陽被遮住多少 */
export const MAP_FRAGMENT = `#version 300 es
${EARTH_SURFACE}
${ECLIPSE_SUNLIGHT}
// 光暈到畫布邊緣前淡出
const float RIM = 1.06;
in vec2 vPosition;
out vec4 color;

void main() {
  float radius = length(vPosition);
  float edge = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  vec3 light = vec3(0.0);
  float alpha = edge;
  if (edge > 0.0) {
    vec2 disc = vPosition / max(1.0, radius);
    vec3 normal = uAxes * vec3(disc, sqrt(max(0.0, 1.0 - dot(disc, disc))));
    // 調暗一點，亮色的線條在沙漠與冰上才看得清楚
    light = sqrt(min(getSurface(disc, getSunlight(normal)) * 0.7, 1.0)) * edge;
  }
  if (edge < 1.0) {
    vec3 halo = getHalo(max(1.0, radius), dot(uAxes * vec3(vPosition / radius, 0.0), uSun));
    halo *= smoothstep(RIM, 1.0, radius) * (1.0 - edge);
    light += halo;
    alpha = max(alpha, max(halo.r, max(halo.g, halo.b)));
  }
  color = vec4(light, alpha);
}`;
