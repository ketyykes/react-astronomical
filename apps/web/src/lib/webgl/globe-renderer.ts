import { type GeoPoint, getAxes, getDirection } from "./globe-view";
import { createProgram } from "./program";

const MAX_PIXEL_RATIO = 2;
// 球體邊緣與畫布邊緣的距離（CSS 像素），邊緣上的標記才不會被切掉
const MARGIN = 6;

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uCenter;
uniform float uRadius;
uniform mat3 uAxes;
uniform vec3 uSun;
uniform sampler2D uSurface;
out vec4 color;

const float PI = 3.14159265;

void main() {
  vec2 position = (gl_FragCoord.xy - uCenter) / uRadius;
  float radius = length(position);
  // 邊緣一個像素寬的範圍逐漸透明
  float alpha = clamp((1.0 - radius) * uRadius + 0.5, 0.0, 1.0);
  if (alpha == 0.0) {
    color = vec4(0.0);
    return;
  }
  float depth = sqrt(max(0.0, 1.0 - radius * radius));
  vec3 direction = normalize(uAxes * vec3(position, depth));
  vec2 surface = vec2(
    atan(direction.y, direction.x) / (2.0 * PI) + 0.5,
    0.5 - atan(direction.z, length(direction.xy)) / PI
  );

  // 自行計算貼圖的縮小程度：讓顯示卡由相鄰像素推算時，經度在換日線與兩極不連續，會出現一條接縫。
  // 愈靠近邊緣，一個像素涵蓋的地面愈長
  float texels = float(textureSize(uSurface, 0).y) / (PI * uRadius);
  float level = max(0.0, log2(texels / sqrt(max(depth, 0.02))));
  vec3 ground = textureLod(uSurface, surface, level).rgb;

  // 黑夜的一側保留三成亮度，地形與標記仍看得清楚；邊緣稍微變暗，看起來才是球體
  float daylight = smoothstep(-0.12, 0.2, dot(direction, uSun));
  float light = mix(0.35, 1.0, daylight) * mix(0.75, 1.0, sqrt(depth));
  color = vec4(ground * light * alpha, alpha);
}`;

export interface GlobeRenderer {
  /** 等距圓柱投影的影像，經度 0 度在中央、北方在上 */
  setSurface: (image: ImageBitmap) => void;
  /** 畫出 center 在正中央的球體 */
  draw: (center: GeoPoint) => void;
  destroy: () => void;
}

/** 球體的半徑（CSS 像素） */
export function getGlobeRadius(width: number, height: number): number {
  return Math.min(width, height) / 2 - MARGIN;
}

/** 建立球體的繪製器，sun 是太陽直射點；瀏覽器不支援 WebGL 2 或著色器無法編譯時回傳 null */
export function createGlobeRenderer(
  canvas: HTMLCanvasElement,
  sun: GeoPoint,
): GlobeRenderer | null {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) {
    return null;
  }
  // 瀏覽器限制 WebGL 環境的數量，離開頁面時立刻歸還，連同所有資源
  const destroy = () => gl.getExtension("WEBGL_lose_context")?.loseContext();

  const program = createProgram(gl, VERTEX, FRAGMENT);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    destroy();
    return null;
  }
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  gl.uniform3fv(gl.getUniformLocation(program, "uSun"), getDirection(sun));
  const uniforms = {
    center: gl.getUniformLocation(program, "uCenter"),
    radius: gl.getUniformLocation(program, "uRadius"),
    axes: gl.getUniformLocation(program, "uAxes"),
  };

  function setSurface(image: ImageBitmap) {
    if (!gl) {
      return;
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  function draw(center: GeoPoint) {
    if (!gl || gl.isContextLost()) {
      return;
    }
    const { clientWidth, clientHeight } = canvas;
    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    const width = Math.max(1, Math.round(clientWidth * ratio));
    const height = Math.max(1, Math.round(clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    const { right, up, toward } = getAxes(center);
    gl.uniform2f(uniforms.center, width / 2, height / 2);
    gl.uniform1f(uniforms.radius, getGlobeRadius(clientWidth, clientHeight) * ratio);
    gl.uniformMatrix3fv(uniforms.axes, false, [...right, ...up, ...toward]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { setSurface, draw, destroy };
}
