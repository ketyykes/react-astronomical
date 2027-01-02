import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { Vector3 } from "@/lib/webgl/planet-axes";
import { createPlanetPainter } from "@/lib/webgl/planet-painter";

import type { LivePlanetId } from "../use-live-planet";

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
  const paint = await createPlanetPainter(gl, [id]);
  if (!paint) return null;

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
      paint({ id, pixels: (radius * size) / 2, axes, sun });
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
