import milkyWayUrl from "@/assets/sky/milky-way-large.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadMilkyWay, loadStars } from "@/lib/live-sky/sky-assets";
import { getSkyAxes } from "@/lib/live-sky/sky-axes";
import { waitForPrograms } from "@/lib/webgl/program";

import {
  decodeFaintStars,
  FOCAL,
  getGlowLevel,
  getHazeLevel,
  getMilkyWayLevel,
  getSceneStars,
  PLACE,
  TIME,
  VIEW,
} from "./city-scene";
// 由 scripts/generate-faint-stars.ts 產生
import faintStarsUrl from "./faint-stars.bin?url";
import { createGlow } from "./glow";

const AXES = getSkyAxes(VIEW, PLACE, TIME);
// 肉眼看沒有這麼亮，說明有寫
const MILKY_WAY_GLOW = 3;

export interface CitySkyRenderer extends LiveRenderer {
  draw: (faintest: number) => void;
}

async function loadFaintStars() {
  const response = await fetch(faintStarsUrl);
  if (!response.ok) throw new Error(`較暗的恆星資料回傳 ${response.status}`);
  return decodeFaintStars(await response.arrayBuffer());
}

/** 建立光害比較的繪製器；無法繪製時為 null */
export async function createCitySkyRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<CitySkyRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const [bright, faint, milkyWay] = await Promise.all([
    loadStars(),
    loadFaintStars(),
    loadMilkyWay(milkyWayUrl),
  ]);
  const sky = createDeepSky(gl, { stars: getSceneStars([bright, faint]), milkyWay }, 2);
  const glow = createGlow(gl);
  const programs = [...sky.programs, glow.program];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = sky.setUp();
  const drawGlow = glow.setUp();
  let shown = "";
  let maxPixelRatio = 2;
  return {
    draw(faintest) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      // 天空不會動，沒有改變時不必重畫
      const next = [faintest, ratio, clientWidth, clientHeight].join();
      if (next === shown) return;
      shown = next;

      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      const focal = (FOCAL * Math.min(clientWidth, clientHeight)) / 100;
      drawSky({
        axes: AXES,
        center: [0, 0],
        unit,
        focal,
        ratio,
        glow: MILKY_WAY_GLOW * getMilkyWayLevel(faintest),
        faintest,
      });
      drawGlow(
        unit,
        focal,
        (VIEW.altitude * Math.PI) / 180,
        getGlowLevel(faintest),
        getHazeLevel(faintest),
      );
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
