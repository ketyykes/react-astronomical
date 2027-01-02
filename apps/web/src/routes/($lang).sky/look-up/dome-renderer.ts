import milkyWayUrl from "@/assets/sky/milky-way-large.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { getBodyPosition, getMoonLight, type SkyFrame } from "@/lib/astronomy/sky-frame";
import { createAtmosphere } from "@/lib/live-sky/atmosphere";
import { SCREEN_VERTEX } from "@/lib/live-sky/atmosphere-shaders";
import { createConstellationLines } from "@/lib/live-sky/constellation-lines";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { FOCAL, getFaintest, getNightAxes, getNightLevel } from "@/lib/live-sky/night-scene";
import { loadMilkyWay, loadStars } from "@/lib/live-sky/sky-assets";
import { getDaySun, getGain, SUN_RADIUS } from "@/lib/live-sky/sun-light";
import { getViewAxes, type ViewDirection } from "@/lib/live-sky/view-direction";
import type { GeoPoint } from "@/lib/webgl/globe-view";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { DOME_FRAGMENT } from "./dome-shader";

const DEGREE = Math.PI / 180;
// 肉眼看沒有這麼亮，說明有寫
const MILKY_WAY_GLOW = 2.4;
const LINE_STRENGTH = 0.3;

export interface DomeRenderer extends LiveRenderer {
  draw: (frame: SkyFrame, place: GeoPoint, time: number, view: ViewDirection) => void;
}

/** 建立從地面抬頭看的天空；無法繪製時為 null */
export async function createDomeRenderer(
  canvas: HTMLCanvasElement,
  constellationLines: number[][][],
  isForced: boolean,
): Promise<DomeRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  // 天空的亮度相差幾萬倍，要存成浮點數
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const [stars, milkyWay] = await Promise.all([loadStars(), loadMilkyWay(milkyWayUrl)]);
  const deepSky = createDeepSky(gl, { stars, milkyWay }, 2);
  const lines = createConstellationLines(gl, constellationLines);
  const atmosphere = createAtmosphere(gl);
  const domeProgram = createProgram(gl, SCREEN_VERTEX, DOME_FRAGMENT);
  const programs = [domeProgram, lines.program, ...atmosphere.programs, ...deepSky.programs];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawStars = deepSky.setUp();
  const drawLines = lines.setUp();
  const emptyArray = gl.createVertexArray();
  const sky = atmosphere.setUp([domeProgram]);
  const uniforms = getUniforms(gl, domeProgram, [
    "uAxes",
    "uUnit",
    "uFocal",
    "uMoonlight",
    "uNight",
    "uGain",
    "uPixel",
    "uSunRay",
    "uRadius",
    "uFlatten",
  ]);

  let shown = "";
  let maxPixelRatio = 2;
  return {
    draw(frame, place, time, view) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      // 時刻與方向都沒變時不必重畫
      const state = [frame.start, place.latitude, place.longitude, time];
      const next = [...state, view.azimuth, view.altitude, ratio, clientWidth, clientHeight].join();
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
      const sun = getDaySun(time, place);
      const moon = getBodyPosition(frame, "moon", time);
      // 看得到多暗的星和疊在上面的名稱要一致，所以用同一個太陽高度
      const { altitude: sunAltitude } = getBodyPosition(frame, "sun", time);
      const night = getNightLevel(sunAltitude);
      const gain = getGain(sun.altitude);
      // 月光會蓋過銀河，也照亮天空與地面
      const moonlight =
        getMoonLight(frame, time).illumination * Math.max(0, Math.min(1, moon.altitude / 15));

      sky.update(sun.altitude, gain);
      const axes = getNightAxes(view, frame, time);
      drawStars({
        axes,
        center: [0, 0],
        unit,
        focal,
        ratio,
        glow: MILKY_WAY_GLOW * night * night * (1 - 0.88 * moonlight),
        faintest: getFaintest(sunAltitude),
      });
      if (night > 0) drawLines(axes, unit, focal, LINE_STRENGTH * night);

      sky.bind();
      gl.enable(gl.BLEND);
      gl.bindVertexArray(emptyArray);
      gl.viewport(0, 0, width, height);
      gl.useProgram(domeProgram);
      gl.uniformMatrix3fv(uniforms.uAxes, false, getViewAxes(view).flat());
      gl.uniform2fv(uniforms.uUnit, unit);
      gl.uniform1f(uniforms.uFocal, focal);
      gl.uniform1f(uniforms.uMoonlight, moonlight);
      gl.uniform1f(uniforms.uNight, night);
      gl.uniform1f(uniforms.uGain, gain);
      gl.uniform1f(uniforms.uPixel, 1 / focal / ratio);
      const [azimuth, altitude] = [sun.azimuth * DEGREE, sun.altitude * DEGREE];
      gl.uniform3f(
        uniforms.uSunRay,
        Math.cos(altitude) * Math.sin(azimuth),
        Math.cos(altitude) * Math.cos(azimuth),
        Math.sin(altitude),
      );
      gl.uniform1f(uniforms.uRadius, SUN_RADIUS * DEGREE);
      gl.uniform1f(uniforms.uFlatten, sun.flatten);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
