import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createAtmosphere } from "@/lib/live-sky/atmosphere";
import { SCREEN_VERTEX } from "@/lib/live-sky/atmosphere-shaders";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { getFocal, type StandCamera } from "@/lib/live-surface/camera";
import { createShadowMap, drawShape, uploadMesh } from "@/lib/live-surface/ground-buffers";
import { GROUND_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX } from "@/lib/live-surface/surface-shaders";
import { createRocks, createTerrain } from "@/lib/live-surface/terrain";
import { getAxes, getDirection, getShadowAxes } from "@/lib/live-surface/view";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { GROUND_FRAGMENT, MARS_AIR, SKY_FRAGMENT } from "./mars-shaders";
import { getGain, getNight, type SolView } from "./sol-scene";

const DEGREE = Math.PI / 180;
// 眼睛離地面多高（公尺）
const EYE_HEIGHT = 1.7;
// 石頭散布在這個距離以內（公尺）；陰影也只算到這裡
const REACH = 46;
// 地面的樣子是示意；遠山不高，才看得到太陽落到地平線
const GROUND = { rough: 0.55, mountain: 420, rocks: 620, reach: REACH };
// 前三個貼圖位置是大氣的表
const SHADOW_UNIT = 3;
// 太陽低於這個仰角才看得到星星
const STAR_ALTITUDE = -5;

export interface SolFrame {
  view: SolView;
  camera: StandCamera;
  // 太陽的視半徑（度）
  sunRadius: number;
}

export interface SolRenderer extends LiveRenderer {
  draw: (frame: SolFrame) => void;
}

/** 建立站在火星上看到的畫面；無法繪製時為 null */
export async function createSolRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<SolRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    failIfMajorPerformanceCaveat: !isForced,
  });
  // 天空的亮度相差很多，要存成浮點數
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const deepSky = createDeepSky(gl, await loadSkyAssets());
  const atmosphere = createAtmosphere(gl, MARS_AIR);
  const programs = [
    createProgram(gl, SCREEN_VERTEX, SKY_FRAGMENT),
    createProgram(gl, GROUND_VERTEX, GROUND_FRAGMENT),
    createProgram(gl, SHADOW_VERTEX, SHADOW_FRAGMENT),
  ];
  const all = [...deepSky.programs, ...atmosphere.programs, ...programs];
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawStars = deepSky.setUp();
  const air = atmosphere.setUp(programs.slice(0, 2));
  const [sky, ground, shadow] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...(["uAxes", "uUnit", "uFocal", "uRatio", "uSun", "uRadius", "uGain"] as const),
      ...(["uEarth", "uEarthLevel"] as const),
      ...(["uShadowAxes", "uEye", "uReach", "uShadow"] as const),
    ]),
  }));
  const emptyArray = gl.createVertexArray();
  const drawShadow = createShadowMap(gl, SHADOW_UNIT);
  const terrain = uploadMesh(gl, await createTerrain(GROUND));
  const rocks = uploadMesh(gl, await createRocks(GROUND));

  let maxPixelRatio = 2;
  return {
    draw({ view, camera, sunRadius }) {
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0) return;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const axes = getAxes(camera);
      const focal = getFocal(camera.field, clientHeight);
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      const gain = getGain(view.sun.altitude);
      const night = getNight(view.sun.altitude);
      const shadowAxes = getShadowAxes(view.sun);

      air.update(view.sun.altitude, gain);
      drawShadow(() => {
        gl.useProgram(shadow.program);
        gl.uniformMatrix3fv(shadow.uShadowAxes, false, shadowAxes);
        gl.uniform1f(shadow.uReach, REACH);
        drawShape(gl, rocks);
      });

      gl.viewport(0, 0, width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (view.sun.altitude < STAR_ALTITUDE) {
        // 星空用赤道座標：把當地的東、北、上換過去
        drawStars({
          axes: [0, 3, 6].flatMap((start) =>
            [0, 1, 2].map((axis) =>
              view.basis.reduce((sum, side, index) => sum + axes[start + index] * side[axis], 0),
            ),
          ),
          center: [0, 0],
          unit,
          focal,
          ratio,
          glow: 1.6 * night,
          // 底色也由 0 開始，星星剛出現時天空才不會突然變亮
          base: night,
          // 天色愈暗，看得到的星星愈多
          faintest: 8 * night,
        });
      }
      air.bind();
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const part of [sky, ground]) {
        gl.useProgram(part.program);
        gl.uniformMatrix3fv(part.uAxes, false, axes);
        gl.uniform2fv(part.uUnit, unit);
        gl.uniform1f(part.uFocal, focal);
        gl.uniform3fv(part.uSun, getDirection(view.sun));
        gl.uniform1f(part.uRadius, sunRadius * DEGREE);
        gl.uniform1f(part.uGain, gain);
      }
      gl.useProgram(sky.program);
      gl.uniform1f(sky.uRatio, ratio);
      gl.uniform3fv(sky.uEarth, getDirection(view.earth));
      gl.uniform1f(sky.uEarthLevel, Math.min(1, night * 12));
      gl.bindVertexArray(emptyArray);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(ground.program);
      gl.uniformMatrix3fv(ground.uShadowAxes, false, shadowAxes);
      gl.uniform3f(ground.uEye, 0, 0, EYE_HEIGHT);
      gl.uniform1f(ground.uReach, REACH);
      gl.uniform1i(ground.uShadow, SHADOW_UNIT);
      drawShape(gl, terrain);
      drawShape(gl, rocks);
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
