import dayUrl from "@/assets/earth/day.webp";
import nightUrl from "@/assets/earth/night.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { getMoment, projectToGround } from "@/lib/eclipse-map/besselian";
import { setShadow } from "@/lib/eclipse-map/sunlight-shader";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { createEarthPainter, toEarthFixed } from "@/lib/webgl/earth-painter";
import { getDirection } from "@/lib/webgl/globe-view";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";
import { createSpacePainter } from "@/lib/webgl/space-painter";

import { getBand, getCamera, type Pose, type TotalEclipse, type Vector } from "./tour-scene";
import { BAND_FRAGMENT, BAND_VERTEX, SHADOW_DAYLIGHT } from "./tour-shaders";

const DEGREE = Math.PI / 180;
const BAND_STEPS = 240;
// 全食帶稍微高於地面，才不會和地球的邊緣重疊
const BAND_HEIGHT = 1.0015;

export interface TourFrame {
  pose: Pose;
  // 畫哪一次的月影與全食帶、離食甚的小時數，以及有多深（0–1）
  index: number;
  hours: number;
  level: number;
}

export interface TourRenderer extends LiveRenderer {
  draw: (frame: TourFrame) => void;
}

/** 建立跟著月影飛過地球的畫面；無法繪製時為 null */
export async function createTourRenderer(
  canvas: HTMLCanvasElement,
  eclipses: TotalEclipse[],
  isForced: boolean,
): Promise<TourRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const [sky, day, night] = await Promise.all([
    loadSkyAssets(),
    loadImage(dayUrl),
    loadImage(nightUrl),
  ]);
  const deepSky = createDeepSky(gl, sky);
  const painter = createSpacePainter(gl);
  const globe = createEarthPainter(gl, day, night, SHADOW_DAYLIGHT);
  const bandProgram = createProgram(gl, BAND_VERTEX, BAND_FRAGMENT);
  const programs = [...deepSky.programs, ...painter.programs, ...globe.programs, bandProgram];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = deepSky.setUp();
  const startFrame = painter.setUp();
  const drawEarth = globe.setUp();
  const [earthProgram] = globe.programs;
  const shadow = getUniforms(gl, earthProgram, ["uShadow", "uAxis", "uCone", "uShadowLevel"]);
  const band = getUniforms(gl, bandProgram, [
    ...(["uAxes", "uPosition", "uUnit", "uFocal"] as const),
    ...(["uNow", "uLevel", "uSpot"] as const),
  ]);

  const bandArrays = eclipses.map(({ elements }) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const points = getBand(elements, BAND_STEPS).flatMap(({ hours, left, right }) =>
      [left, right].flatMap((point) => [
        ...getDirection(point).map((value) => value * BAND_HEIGHT),
        hours,
      ]),
    );
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    return array;
  });
  gl.bindVertexArray(null);

  let maxPixelRatio = 2;
  return {
    draw({ pose, index, hours, level }) {
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0) return;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const camera = getCamera(pose, clientWidth / clientHeight);
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      const focal = clientHeight / 2 / Math.tan((camera.field / 2) * DEGREE);
      const { elements } = eclipses[index];

      drawSky({
        // 星星不隨地球轉動，把鏡頭轉回赤道座標
        axes: [0, 3, 6].flatMap((start) =>
          toEarthFixed(camera.axes.slice(start, start + 3) as Vector, -pose.spin),
        ),
        center: camera.center,
        unit,
        focal,
        ratio,
        glow: 1,
      });
      const frame = { camera, width: clientWidth, height: clientHeight, ratio };
      const pen = startFrame(frame);

      const moment = getMoment(elements, hours);
      gl.useProgram(earthProgram);
      setShadow(gl, shadow, elements, moment);
      gl.uniform1f(shadow.uShadowLevel, level);
      drawEarth({ ...frame, pen, sun: pose.sun, spin: 0 });

      const spot = projectToGround(moment, moment.x, moment.y);
      gl.useProgram(bandProgram);
      gl.uniformMatrix3fv(band.uAxes, false, camera.axes);
      gl.uniform3fv(band.uPosition, camera.position);
      gl.uniform2fv(band.uUnit, unit);
      gl.uniform1f(band.uFocal, focal);
      gl.uniform1f(band.uNow, hours);
      gl.uniform1f(band.uLevel, level);
      gl.uniform4f(
        band.uSpot,
        ...getDirection(spot),
        Math.abs(moment.l2 - spot.zeta * elements.tanF2),
      );
      gl.bindVertexArray(bandArrays[index]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (BAND_STEPS + 1) * 2);
      gl.bindVertexArray(null);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
