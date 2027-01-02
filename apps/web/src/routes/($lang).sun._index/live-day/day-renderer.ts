import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { SunDay } from "@/lib/astronomy/sun-times";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { getSkyAxes } from "@/lib/live-sky/sky-axes";
import { getViewAxes } from "@/lib/live-sky/view-direction";
import type { GeoPoint } from "@/lib/webgl/globe-view";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import {
  SCATTERING_FRAGMENT,
  SCREEN_VERTEX,
  SKY_FRAGMENT,
  TRANSMITTANCE_FRAGMENT,
} from "./atmosphere-shaders";
import { getDaySun, getDayView, getGain, SUN_RADIUS } from "./day-scene";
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
  const [passProgram, scatteringProgram, skyProgram, sceneProgram] = [
    TRANSMITTANCE_FRAGMENT,
    SCATTERING_FRAGMENT,
    SKY_FRAGMENT,
    SCENE_FRAGMENT,
  ].map((fragment) => createProgram(gl, SCREEN_VERTEX, fragment));
  const programs = [passProgram, scatteringProgram, skyProgram, sceneProgram, ...deepSky.programs];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawStars = deepSky.setUp();
  const emptyArray = gl.createVertexArray();
  const transmittance = createTable(gl, 512, 64);
  const scattering = createTable(gl, 64, 32);
  const sky = createTable(gl, 128, 256);
  for (const program of [scatteringProgram, skyProgram, sceneProgram]) {
    gl.useProgram(program);
    const samplers = getUniforms(gl, program, ["uTransmittance", "uScattering", "uSky"]);
    gl.uniform1i(samplers.uTransmittance, 0);
    gl.uniform1i(samplers.uScattering, 1);
    gl.uniform1i(samplers.uSky, 2);
  }
  const skyUniforms = getUniforms(gl, skyProgram, ["uSun", "uGain"]);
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

  function bindTables() {
    gl!.disable(gl!.BLEND);
    gl!.bindVertexArray(emptyArray);
    for (const [unit, { texture }] of [transmittance, scattering, sky].entries()) {
      gl!.activeTexture(gl!.TEXTURE0 + unit);
      gl!.bindTexture(gl!.TEXTURE_2D, texture);
    }
  }
  function fill(table: Table, program: WebGLProgram, unit: number) {
    // 不能一面讀、一面寫同一張表
    gl!.activeTexture(gl!.TEXTURE0 + unit);
    gl!.bindTexture(gl!.TEXTURE_2D, null);
    gl!.useProgram(program);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, table.framebuffer);
    gl!.viewport(0, 0, table.width, table.height);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.bindTexture(gl!.TEXTURE_2D, table.texture);
  }
  // 這兩張表和太陽的位置無關，只算一次
  bindTables();
  fill(transmittance, passProgram, 0);
  fill(scattering, scatteringProgram, 1);

  let skyAltitude: number | null = null;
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

      bindTables();
      if (sun.altitude !== skyAltitude) {
        skyAltitude = sun.altitude;
        gl.useProgram(skyProgram);
        gl.uniform1f(skyUniforms.uSun, sun.altitude * DEGREE);
        gl.uniform1f(skyUniforms.uGain, gain);
        fill(sky, skyProgram, 2);
      }
      if (sun.altitude < STAR_ALTITUDE) {
        drawStars({
          axes: getSkyAxes(view, place, time),
          center,
          unit,
          focal,
          ratio,
          glow: MAX_GLOW * night,
        });
        bindTables();
        gl.enable(gl.BLEND);
      }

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

interface Table {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
}

/** 存計算結果的貼圖 */
function createTable(gl: WebGL2RenderingContext, width: number, height: number): Table {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, framebuffer, width, height };
}
