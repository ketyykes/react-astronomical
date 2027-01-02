// 由 NASA 科學視覺化工作室 Deep Star Maps 2020 的 milkyway_2020_4k.exr 轉成 sRGB、縮成 3072 像素寬，
// 很暗的地方稍微模糊，去掉雜訊；https://svs.gsfc.nasa.gov/4851/
import milkyWayUrl from "@/assets/sky/milky-way-large.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadMilkyWay, loadStars } from "@/lib/live-sky/sky-assets";
import { getSkyAxes } from "@/lib/live-sky/sky-axes";
import type { ViewDirection } from "@/lib/live-sky/view-direction";
import type { GeoPoint } from "@/lib/webgl/globe-view";
import { waitForPrograms } from "@/lib/webgl/program";

import { FOCAL } from "./milky-way-scene";

// 肉眼看沒有這麼亮，圖說有寫
const GLOW = 3;

export interface MilkyWayRenderer extends LiveRenderer {
  draw: (view: ViewDirection, place: GeoPoint, time: number) => void;
}

/** 建立銀河的繪製器；無法繪製時為 null */
export async function createMilkyWayRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<MilkyWayRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const [stars, milkyWay] = await Promise.all([loadStars(), loadMilkyWay(milkyWayUrl)]);
  const sky = createDeepSky(gl, { stars, milkyWay }, 1);
  await waitForPrograms(gl, sky.programs);
  if (sky.programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = sky.setUp();
  let shown = "";
  let maxPixelRatio = 2;
  return {
    draw(view, place, time) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      // 天空不會動，沒有轉頭或改變大小時不必重畫
      const state = [view.azimuth, view.altitude, place.latitude, place.longitude, time].join();
      const next = [state, ratio, clientWidth, clientHeight].join();
      if (next === shown) return;
      shown = next;

      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      drawSky({
        axes: getSkyAxes(view, place, time),
        center: [0, 0],
        unit: [2 / clientWidth, 2 / clientHeight],
        focal: (FOCAL * Math.min(clientWidth, clientHeight)) / 100,
        ratio,
        glow: GLOW,
      });
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
