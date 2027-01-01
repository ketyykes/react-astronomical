import jupiterUrl from "@/assets/planets/jupiter.webp";
import mercuryUrl from "@/assets/planets/mercury.webp";
import ringUrl from "@/assets/planets/saturn-ring.webp";
import saturnUrl from "@/assets/planets/saturn.webp";
import venusUrl from "@/assets/planets/venus.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { loadImage } from "@/lib/webgl/load-image";
import { BODY_VERTEX, PLANET_FRAGMENT } from "@/lib/webgl/planet-shaders";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import type { LivePlanetId } from "../use-live-planet";
import type { Vector3 } from "./planet-scene";

// 極半徑比赤道半徑短的比例，NASA：https://nssdc.gsfc.nasa.gov/planetary/factsheet/；大氣在邊緣透出的光是示意
const BODIES: Record<LivePlanetId, { url: string; flattening: number; haze: Vector3 }> = {
  mercury: { url: mercuryUrl, flattening: 0, haze: [0, 0, 0] },
  venus: { url: venusUrl, flattening: 0, haze: [0.35, 0.28, 0.16] },
  jupiter: { url: jupiterUrl, flattening: 0.06487, haze: [0.1, 0.09, 0.08] },
  saturn: { url: saturnUrl, flattening: 0.09796, haze: [0.1, 0.09, 0.06] },
};
// 背光的一面留一點點光，才看得出還有一半
const AMBIENT = 0.012;
// 環最扁時，在畫面上大約多少像素寬
const MIN_RING_PIXELS = 1.5;
// 以赤道半徑為 1，要畫到多遠
const PLANET_EXTENT = 1.1;
const RING_EXTENT = 2.36;

export interface PlanetRenderer extends LiveRenderer {
  /** radius 是赤道半徑佔畫布一半寬度的比例；axes 與 sun 以畫面的座標表示 */
  draw: (view: { radius: number; axes: Vector3[]; sun: Vector3 }) => void;
}

/** 建立單一行星的繪製器，背景透明；無法繪製或裝置太慢時為 null */
export async function createPlanetRenderer(
  canvas: HTMLCanvasElement,
  id: LivePlanetId,
  isForced: boolean,
): Promise<PlanetRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const { url, flattening, haze } = BODIES[id];
  const hasRing = id === "saturn";
  const program = createProgram(gl, BODY_VERTEX, PLANET_FRAGMENT);
  const [surface, ring] = await Promise.all([
    loadImage(url),
    hasRing ? loadImage(ringUrl) : null,
    waitForPrograms(gl, [program]),
  ]);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const uniforms = getUniforms(gl, program, [
    "uUnit",
    "uRadius",
    "uExtent",
    "uBody",
    "uSun",
    "uHaze",
    "uPixels",
    "uAmbient",
    "uHasRing",
    "uRing",
    "uStretch",
    "uMinTilt",
  ]);
  const surfaceTexture = createSurfaceTexture(gl, surface, gl.REPEAT);
  const ringTexture = ring && createSurfaceTexture(gl, ring, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, ringTexture);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, surfaceTexture);
  gl.bindVertexArray(gl.createVertexArray());
  gl.useProgram(program);
  gl.uniform2f(uniforms.uUnit, 1, 1);
  gl.uniform1i(uniforms.uRing, 1);
  gl.uniform1i(uniforms.uHasRing, hasRing ? 1 : 0);
  gl.uniform1f(uniforms.uExtent, hasRing ? RING_EXTENT : PLANET_EXTENT);
  gl.uniform1f(uniforms.uStretch, 1 / (1 - flattening) - 1);
  gl.uniform1f(uniforms.uAmbient, AMBIENT);
  gl.uniform3fv(uniforms.uHaze, haze);

  let maxPixelRatio = 2;

  return {
    draw({ radius, axes, sun }) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const size = Math.max(1, Math.round(canvas.clientWidth * ratio));
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uniforms.uRadius, radius);
      const pixels = (radius * size) / 2;
      gl.uniform1f(uniforms.uPixels, pixels);
      gl.uniform1f(uniforms.uMinTilt, MIN_RING_PIXELS / pixels);
      gl.uniformMatrix3fv(uniforms.uBody, false, axes.flat());
      gl.uniform3fv(uniforms.uSun, sun);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
