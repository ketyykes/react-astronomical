import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { PlanetId } from "@/lib/astronomy/planets.server";
import { getPlanetAxes, type Vector3 } from "@/lib/webgl/planet-axes";
import { createPlanetPainter } from "@/lib/webgl/planet-painter";

import { PLANET_IDS, type PlanetLook } from "./planet-looks";

// 水星與火星反射的光少，調亮一些，和其他行星相近
const GAIN: Partial<Record<PlanetId, number>> = { mercury: 1.7, mars: 1.9 };

// 金星與天王星的自轉和其他行星相反
const RETROGRADE: PlanetId[] = ["venus", "uranus"];

export interface LineupPlanet {
  id: PlanetId;
  // 中心離畫布左上角多遠（CSS 像素）
  x: number;
  y: number;
  look: PlanetLook;
}

export interface LineupRenderer extends LiveRenderer {
  /** arcsec 是一角秒有幾個 CSS 像素；longitude 是正對我們的經度（度），自轉相反的行星取負值 */
  draw: (view: { planets: LineupPlanet[]; arcsec: number; longitude: number }) => void;
}

/** 在同一張畫布上以同一個比例畫七顆行星；無法繪製或裝置太慢時為 null */
export async function createLineupRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<LineupRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;
  const paint = await createPlanetPainter(gl, PLANET_IDS);
  if (!paint) return null;

  let maxPixelRatio = 2;

  return {
    draw({ planets, arcsec, longitude }) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const { id, x, y, look } of planets) {
        paint({
          id,
          center: [(x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2],
          pixels: (look.diameter / 2) * arcsec * ratio,
          axes: getPlanetAxes({
            ...look,
            longitude: RETROGRADE.includes(id) ? -longitude : longitude,
          }),
          sun: look.sun.map((value) => value * (GAIN[id] ?? 1)) as Vector3,
        });
      }
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
