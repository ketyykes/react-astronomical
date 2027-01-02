import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { SunDay } from "@/lib/astronomy/sun-times";
import { createAtmosphere } from "@/lib/live-sky/atmosphere";
import { SCREEN_VERTEX } from "@/lib/live-sky/atmosphere-shaders";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { getSkyAxes } from "@/lib/live-sky/sky-axes";
import { getDaySun, getGain, SUN_RADIUS } from "@/lib/live-sky/sun-light";
import { getViewAxes } from "@/lib/live-sky/view-direction";
import type { GeoPoint } from "@/lib/webgl/globe-view";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { getDayView } from "./day-scene";
import { SCENE_FRAGMENT } from "./scene-shader";

const DEGREE = Math.PI / 180;
// 太陽低於這個仰角才看得到星星
const STAR_ALTITUDE = -4;
// 太陽在這兩個仰角之間，銀河逐漸出現；肉眼看沒有這麼亮，說明有寫
const NIGHT_START = -10;
const NIGHT_END = -17;
const MAX_GLOW = 3;
// 天空是柔和的漸層，不需要更細
const MAX_PIXEL_RATIO = 1.5;

export interface DayRenderer extends LiveRenderer {
  draw: (time: number, day: SunDay, place: GeoPoint, clock: number) => void;
}

/** 建立這一天的天空；無法繪製時為 null */
export async function createDayRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<DayRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  // 天空的亮度相差幾萬倍，要存成浮點數
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const deepSky = createDeepSky(gl, await loadSkyAssets());
  const atmosphere = createAtmosphere(gl);
  const sceneProgram = createProgram(gl, SCREEN_VERTEX, SCENE_FRAGMENT);
  const programs = [sceneProgram, ...atmosphere.programs, ...deepSky.programs];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawStars = deepSky.setUp();
  const emptyArray = gl.createVertexArray();
  const sky = atmosphere.setUp([sceneProgram]);
  const uniforms = getUniforms(gl, sceneProgram, [
    "uAxes",
    "uCenter",
    "uUnit",
    "uFocal",
    "uTime",
    "uNight",
    "uGain",
    "uPixel",
    "uSunRay",
    "uRadius",
    "uFlatten",
  ]);

  let maxPixelRatio = MAX_PIXEL_RATIO;
  return {
    draw(time, day, place, clock) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0) return;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const sun = getDaySun(time, place);
      const view = getDayView(sun, day, place);
      const focal = clientHeight / 2 / Math.tan((view.field / 2) * DEGREE);
      const center: [number, number] = [0, 0];
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      const gain = getGain(sun.altitude);
      const darkness = (sun.altitude - NIGHT_START) / (NIGHT_END - NIGHT_START);
      const night = Math.min(1, Math.max(0, darkness));

      sky.update(sun.altitude, gain);
      if (sun.altitude < STAR_ALTITUDE) {
        drawStars({
          axes: getSkyAxes(view, place, time),
          center,
          unit,
          focal,
          ratio,
          glow: MAX_GLOW * night,
        });
        sky.bind();
        gl.enable(gl.BLEND);
      } else {
        gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(emptyArray);

      gl.viewport(0, 0, width, height);
      gl.useProgram(sceneProgram);
      gl.uniformMatrix3fv(uniforms.uAxes, false, getViewAxes(view).flat());
      gl.uniform2fv(uniforms.uCenter, center);
      gl.uniform2fv(uniforms.uUnit, unit);
      gl.uniform1f(uniforms.uFocal, focal);
      gl.uniform1f(uniforms.uTime, clock);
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
      maxPixelRatio = Math.min(MAX_PIXEL_RATIO, value);
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
