import dayUrl from "@/assets/earth/day.webp";
import nightUrl from "@/assets/earth/night.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { type BesselianElements, getMoment, POLAR_RATIO } from "@/lib/eclipse-map/besselian";
import { createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { type GeoPoint, getAxes } from "@/lib/webgl/globe-view";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { MAP_FRAGMENT, MAP_VERTEX } from "./map-shaders";

/** 畫布涵蓋的範圍：左下角與邊長，單位是地球半徑，向上為正 */
export interface MapFrame {
  x: number;
  y: number;
  size: number;
}

export interface MapRenderer extends LiveRenderer {
  // hours 是離食甚的小時數
  draw: (view: { center: GeoPoint; hours: number; frame: MapFrame }) => void;
}

/** 建立日食地圖的繪製器；無法繪製時為 null */
export async function createMapRenderer(
  canvas: HTMLCanvasElement,
  elements: BesselianElements,
  isForced: boolean,
): Promise<MapRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const program = createProgram(gl, MAP_VERTEX, MAP_FRAGMENT);
  const [day, night] = await Promise.all([
    loadImage(dayUrl),
    loadImage(nightUrl),
    waitForPrograms(gl, [program]),
  ]);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const uniforms = getUniforms(gl, program, [
    "uView",
    "uAxes",
    "uSun",
    "uHalfway",
    "uPixels",
    "uTexels",
    "uNightLevel",
    "uDay",
    "uNight",
    "uShadow",
    "uAxis",
    "uCone",
  ]);
  for (const [unit, image] of [day, night].entries()) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    createSurfaceTexture(gl, image, gl.REPEAT);
  }
  gl.bindVertexArray(gl.createVertexArray());
  gl.useProgram(program);
  gl.uniform1i(uniforms.uDay, 0);
  gl.uniform1i(uniforms.uNight, 1);
  gl.uniform1f(uniforms.uNightLevel, Math.log2(night.width / day.width));
  gl.uniform3f(uniforms.uCone, elements.tanF1, elements.tanF2, POLAR_RATIO);

  let maxPixelRatio = 2;
  let drawn = "";
  return {
    draw({ center, hours, frame }) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const size = Math.max(1, Math.round(canvas.clientWidth * ratio));
      // 沒有播放時畫面不會變，不必重畫
      const view = [size, hours, frame.x, frame.y, frame.size].join();
      if (view === drawn) return;
      drawn = view;
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      const { right, up, toward } = getAxes(center);
      const { x, y, sinD, cosD, mu, l1, l2 } = getMoment(elements, hours);
      // 月影的軸線指向太陽，直射點就在軸線方向的地點
      const sun = [cosD * Math.cos(mu), -cosD * Math.sin(mu), sinD];
      const halfway = sun.map((value, axis) => value + toward[axis]);
      const length = Math.hypot(...halfway) || 1;
      const pixels = size / frame.size;

      gl.uniform4f(uniforms.uView, frame.x, frame.y, frame.size, frame.size);
      gl.uniformMatrix3fv(uniforms.uAxes, false, [right, up, toward].flat());
      gl.uniform3fv(uniforms.uSun, sun);
      gl.uniform3fv(
        uniforms.uHalfway,
        halfway.map((value) => value / length),
      );
      gl.uniform1f(uniforms.uPixels, pixels);
      gl.uniform1f(uniforms.uTexels, day.width / (2 * Math.PI * pixels));
      gl.uniform4f(uniforms.uShadow, x, y, l1, l2);
      gl.uniform3f(uniforms.uAxis, sinD, cosD, mu);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
