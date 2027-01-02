import milkyWayUrl from "@/assets/sky/milky-way-large.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { getBodyPosition, getMoonLight, type SkyFrame } from "@/lib/astronomy/sky-frame";
import { createConstellationLines } from "@/lib/live-sky/constellation-lines";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { FOCAL, getFaintest, getNightAxes, getNightLevel } from "@/lib/live-sky/night-scene";
import { loadMilkyWay, loadStars } from "@/lib/live-sky/sky-assets";
import type { ViewDirection } from "@/lib/live-sky/view-direction";
import { waitForPrograms } from "@/lib/webgl/program";

import { createDusk } from "./dusk";

// 肉眼看沒有這麼亮，說明有寫
const MILKY_WAY_GLOW = 2.4;
const LINE_STRENGTH = 0.3;

export interface NightRenderer extends LiveRenderer {
  draw: (frame: SkyFrame, time: number, view: ViewDirection) => void;
}

/** 建立出生那晚星空的繪製器；無法繪製時為 null */
export async function createNightRenderer(
  canvas: HTMLCanvasElement,
  constellationLines: number[][][],
  isForced: boolean,
): Promise<NightRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const [stars, milkyWay] = await Promise.all([loadStars(), loadMilkyWay(milkyWayUrl)]);
  const sky = createDeepSky(gl, { stars, milkyWay }, 2);
  const lines = createConstellationLines(gl, constellationLines);
  const dusk = createDusk(gl);
  const programs = [...sky.programs, lines.program, dusk.program];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = sky.setUp();
  const drawLines = lines.setUp();
  const drawDusk = dusk.setUp();
  let shown = "";
  let maxPixelRatio = 2;
  return {
    draw(frame, time, view) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      // 暫停又沒有轉頭時不必重畫
      const state = [frame.start, frame.latitude, time, view.azimuth, view.altitude];
      const next = [...state, ratio, clientWidth, clientHeight].join();
      if (next === shown || clientWidth === 0) return;
      shown = next;

      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      const focal = (FOCAL * Math.min(clientWidth, clientHeight)) / 100;
      const axes = getNightAxes(view, frame, time);
      const sun = getBodyPosition(frame, "sun", time);
      const moon = getBodyPosition(frame, "moon", time);
      const night = getNightLevel(sun.altitude);
      // 月光會蓋過銀河
      const moonlight =
        getMoonLight(frame, time).illumination * Math.max(0, Math.min(1, moon.altitude / 15));
      drawSky({
        axes,
        center: [0, 0],
        unit,
        focal,
        ratio,
        glow: MILKY_WAY_GLOW * night * night * (1 - 0.88 * moonlight),
        faintest: getFaintest(sun.altitude),
      });
      drawLines(axes, unit, focal, LINE_STRENGTH * night);
      drawDusk(view, unit, focal, sun);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
