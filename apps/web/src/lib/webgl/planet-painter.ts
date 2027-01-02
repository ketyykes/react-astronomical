import jupiterUrl from "@/assets/planets/jupiter.webp";
import mercuryUrl from "@/assets/planets/mercury.webp";
import neptuneUrl from "@/assets/planets/neptune.webp";
import ringUrl from "@/assets/planets/saturn-ring.webp";
import saturnUrl from "@/assets/planets/saturn.webp";
import uranusUrl from "@/assets/planets/uranus.webp";
import venusUrl from "@/assets/planets/venus.webp";
import type { PlanetId } from "@/lib/astronomy/planets.server";
import { createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { loadImage } from "@/lib/webgl/load-image";
import type { Vector3 } from "@/lib/webgl/planet-axes";
import { BODY_VERTEX, PLANET_FRAGMENT } from "@/lib/webgl/planet-shaders";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

// 極半徑比赤道半徑短的比例，NASA：https://nssdc.gsfc.nasa.gov/planetary/factsheet/；大氣在邊緣透出的光是示意
const BODIES: Record<PlanetId, { url: string; flattening: number; haze: Vector3 }> = {
  mercury: { url: mercuryUrl, flattening: 0, haze: [0, 0, 0] },
  venus: { url: venusUrl, flattening: 0, haze: [0.35, 0.28, 0.16] },
  mars: { url: "/globe/mars.webp", flattening: 0.00589, haze: [0.12, 0.08, 0.06] },
  jupiter: { url: jupiterUrl, flattening: 0.06487, haze: [0.1, 0.09, 0.08] },
  saturn: { url: saturnUrl, flattening: 0.09796, haze: [0.1, 0.09, 0.06] },
  uranus: { url: uranusUrl, flattening: 0.02293, haze: [0.04, 0.08, 0.09] },
  neptune: { url: neptuneUrl, flattening: 0.01708, haze: [0.03, 0.06, 0.1] },
};
// 背光的一面留一點點光，才看得出還有一半
const AMBIENT = 0.012;
// 環最扁時，在畫面上大約多少像素寬
const MIN_RING_PIXELS = 1.5;
// 以赤道半徑為 1，要畫到多遠
const PLANET_EXTENT = 1.1;
const RING_EXTENT = 2.36;

export interface PlanetView {
  id: PlanetId;
  // 中心在畫布上的位置（−1 到 1）；沒有設定時在正中央
  center?: [number, number];
  // 赤道半徑，以畫布的像素表示
  pixels: number;
  // 三個軸（見 getPlanetAxes）與太陽的方向，以畫面的座標表示
  axes: Vector3[];
  sun: Vector3;
}

/** 在既有的畫布上畫行星，背景透明；無法編譯時為 null */
export async function createPlanetPainter(gl: WebGL2RenderingContext, ids: PlanetId[]) {
  const program = createProgram(gl, BODY_VERTEX, PLANET_FRAGMENT);
  const [surfaces, ring] = await Promise.all([
    Promise.all(ids.map((id) => loadImage(BODIES[id].url))),
    ids.includes("saturn") ? loadImage(ringUrl) : null,
    waitForPrograms(gl, [program]),
  ]);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const uniforms = getUniforms(gl, program, [
    "uCenter",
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
  const textures = surfaces.map((surface) => createSurfaceTexture(gl, surface, gl.REPEAT));
  const ringTexture = ring && createSurfaceTexture(gl, ring, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, ringTexture);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindVertexArray(gl.createVertexArray());
  gl.useProgram(program);
  gl.uniform1i(uniforms.uRing, 1);
  gl.uniform1f(uniforms.uRadius, 1);
  gl.uniform1f(uniforms.uAmbient, AMBIENT);

  return ({ id, center = [0, 0], pixels, axes, sun }: PlanetView) => {
    const { flattening, haze } = BODIES[id];
    const hasRing = id === "saturn";
    gl.bindTexture(gl.TEXTURE_2D, textures[ids.indexOf(id)]);
    gl.uniform2fv(uniforms.uCenter, center);
    gl.uniform2f(
      uniforms.uUnit,
      (2 * pixels) / gl.drawingBufferWidth,
      (2 * pixels) / gl.drawingBufferHeight,
    );
    gl.uniform1i(uniforms.uHasRing, hasRing ? 1 : 0);
    gl.uniform1f(uniforms.uExtent, hasRing ? RING_EXTENT : PLANET_EXTENT);
    gl.uniform1f(uniforms.uStretch, 1 / (1 - flattening) - 1);
    gl.uniform3fv(uniforms.uHaze, haze);
    gl.uniform1f(uniforms.uPixels, pixels);
    gl.uniform1f(uniforms.uMinTilt, MIN_RING_PIXELS / pixels);
    gl.uniformMatrix3fv(uniforms.uBody, false, axes.flat());
    gl.uniform3fv(uniforms.uSun, sun);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
