import reliefUrl from "@/assets/mars/relief.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { type GeoPoint, getDirection } from "@/lib/webgl/globe-view";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import type { MarsPlace } from "../mars-places";
import { getCamera, getFocalLength, getNearness, getStudioSun, type Pose } from "./camera";
import { MARS_FRAGMENT, MARS_VERTEX } from "./mars-shaders";
import { DETAILS } from "./terrain";

const RADIANS = Math.PI / 180;
const COLOR_URL = "/globe/mars.webp";
// 靠近看時地形高度放大的倍數；整顆時只放大明暗
const HEIGHT_SCALE = 3;

export interface MarsFrame {
  pose: Pose;
  sun: GeoPoint;
  // 整顆火星的中心（畫布上由左上算起）與半徑，單位是 CSS 像素
  center: { x: number; y: number };
  radius: number;
  // 正在看的細節與出現的程度（0–1）
  place: MarsPlace | null;
  detail: number;
}

export interface MarsRenderer extends LiveRenderer {
  setDetail: (place: MarsPlace, images: { color: ImageBitmap; relief: ImageBitmap }) => void;
  draw: (frame: MarsFrame) => void;
}

const urls = import.meta.glob<string>("@/assets/mars/*.webp", {
  query: "?url",
  import: "default",
  eager: true,
});

/** 下載一個地方的影像與地形 */
export async function loadDetail(place: MarsPlace) {
  const getUrl = (name: string) =>
    Object.entries(urls).find(([path]) => path.endsWith(`/${name}.webp`))![1];
  const [color, relief] = await Promise.all([
    loadImage(getUrl(place)),
    loadImage(getUrl(`${place}-relief`)),
  ]);
  return { color, relief };
}

/** 建立火星的繪製器；無法繪製時為 null */
export async function createMarsRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<MarsRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const program = createProgram(gl, MARS_VERTEX, MARS_FRAGMENT);
  const [color, relief] = await Promise.all([
    loadImage(COLOR_URL),
    loadImage(reliefUrl),
    waitForPrograms(gl, [program]),
  ]);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const upload = (unit: number, image: ImageBitmap, isGray: boolean, isRound: boolean) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const [internal, format] = isGray ? [gl.R8, gl.RED] : [gl.RGBA8, gl.RGBA];
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, isRound ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    image.close();
    return texture;
  };

  upload(0, color, false, true);
  upload(1, relief, true, true);
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const uniforms = getUniforms(gl, program, [
    "uCenter",
    "uFocal",
    "uCamera",
    "uRight",
    "uUp",
    "uForward",
    "uSun",
    "uNear",
    "uScale",
    "uColor",
    "uRelief",
    "uDetailColor",
    "uDetailRelief",
    "uBounds",
    "uDetail",
  ]);
  for (const [unit, name] of (
    ["uColor", "uRelief", "uDetailColor", "uDetailRelief"] as const
  ).entries()) {
    gl.uniform1i(uniforms[name], unit);
  }
  gl.uniform1f(uniforms.uScale, HEIGHT_SCALE);

  const details = new Map<MarsPlace, WebGLTexture[]>();
  let maxPixelRatio = 2;
  return {
    setDetail(place, images) {
      const isRound = DETAILS[place].bounds.east - DETAILS[place].bounds.west === 360;
      details.set(place, [
        upload(2, images.color, false, isRound),
        upload(3, images.relief, true, isRound),
      ]);
    },
    draw({ pose, sun, center, radius, place, detail }) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }

      const near = getNearness(pose);
      const camera = getCamera(pose);
      const [real, studio] = [getDirection(sun), getStudioSun(pose)];
      const light = real.map((value, axis) => value + (studio[axis] - value) * near);
      const length = Math.hypot(...light);

      gl.uniform2f(uniforms.uCenter, center.x * ratio, height - center.y * ratio);
      gl.uniform1f(uniforms.uFocal, getFocalLength(radius) * ratio);
      gl.uniform3fv(uniforms.uCamera, camera.position);
      gl.uniform3fv(uniforms.uRight, camera.right);
      gl.uniform3fv(uniforms.uUp, camera.up);
      gl.uniform3fv(uniforms.uForward, camera.forward);
      gl.uniform3fv(
        uniforms.uSun,
        light.map((value) => value / length),
      );
      gl.uniform1f(uniforms.uNear, near);

      const textures = place && details.get(place);
      gl.uniform1f(uniforms.uDetail, textures ? detail : 0);
      if (textures) {
        const { west, east, south, north } = DETAILS[place].bounds;
        gl.uniform4f(
          uniforms.uBounds,
          west * RADIANS,
          south * RADIANS,
          (east - west) * RADIANS,
          (north - south) * RADIANS,
        );
        for (const [index, texture] of textures.entries()) {
          gl.activeTexture(gl.TEXTURE2 + index);
          gl.bindTexture(gl.TEXTURE_2D, texture);
        }
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
