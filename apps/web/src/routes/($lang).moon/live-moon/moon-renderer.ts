import reliefUrl from "@/assets/moon/relief.webp";
import surfaceUrl from "@/assets/moon/surface.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import type { MoonView } from "../moon-view";
import { MOON_FRAGMENT, MOON_VERTEX } from "./moon-shaders";

const RADIAN = Math.PI / 180;

export interface MoonRenderer extends LiveRenderer {
  // extent 是畫布的一半等於幾個月球半徑
  draw: (view: MoonView, options: { extent: number; isFlipped: boolean }) => void;
}

async function loadImage(url: string): Promise<ImageBitmap> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 回傳 ${response.status}`);
  return createImageBitmap(await response.blob());
}

/** 建立月面的繪製器；無法繪製時為 null */
export async function createMoonRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<MoonRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const program = createProgram(gl, MOON_VERTEX, MOON_FRAGMENT);
  const [images] = await Promise.all([
    Promise.all([loadImage(surfaceUrl), loadImage(reliefUrl)]),
    waitForPrograms(gl, [program]),
  ]);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const uniforms = getUniforms(gl, program, [
    "uSurface",
    "uRelief",
    "uCenter",
    "uSun",
    "uLit",
    "uPixels",
    "uExtent",
    "uFlip",
  ]);
  for (const [unit, image] of images.entries()) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    image.close();
  }
  gl.useProgram(program);
  gl.uniform1i(uniforms.uSurface, 0);
  gl.uniform1i(uniforms.uRelief, 1);
  gl.bindVertexArray(gl.createVertexArray());

  let maxPixelRatio = 2;
  return {
    draw({ sunLongitude, latitude, longitude, size, percent }, { extent, isFlipped }) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const pixels = Math.max(1, Math.round(canvas.clientWidth * ratio));
      if (canvas.width !== pixels) {
        canvas.width = pixels;
        canvas.height = pixels;
        gl.viewport(0, 0, pixels, pixels);
      }
      gl.uniform2f(uniforms.uCenter, longitude * RADIAN, latitude * RADIAN);
      gl.uniform1f(uniforms.uSun, sunLongitude * RADIAN);
      gl.uniform1f(uniforms.uLit, percent / 100);
      gl.uniform1f(uniforms.uExtent, extent / size);
      gl.uniform1f(uniforms.uPixels, (pixels / 2 / extent) * size);
      gl.uniform1f(uniforms.uFlip, isFlipped ? -1 : 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
