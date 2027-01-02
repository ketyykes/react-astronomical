import dayUrl from "@/assets/earth/day.webp";
import nightUrl from "@/assets/earth/night.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { getSiderealAngle } from "@/lib/astronomy/iss-track";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { getFocal, type StandCamera } from "@/lib/live-surface/camera";
import { createShadowMap, drawShape, uploadMesh } from "@/lib/live-surface/ground-buffers";
import { MOON_GROUND } from "@/lib/live-surface/moon-ground";
import {
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  SHADOW_FRAGMENT,
  SHADOW_VERTEX,
  STAR_FRAGMENT,
  STAR_VERTEX,
} from "@/lib/live-surface/surface-shaders";
import { createRocks, createTerrain } from "@/lib/live-surface/terrain";
import {
  getAxes,
  getDirection,
  getShadowAxes,
  SUN_RADIUS,
  type Vector,
} from "@/lib/live-surface/view";
import { createEarthPainter } from "@/lib/webgl/earth-painter";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";
import { createSpacePainter } from "@/lib/webgl/space-painter";

import { getEarthGain, getGroundLight, type StandView } from "./stand-scene";

const DEGREE = Math.PI / 180;
// 眼睛離地面多高（公尺）
const EYE_HEIGHT = 1.7;
// 石頭散布在這個距離以內（公尺）；陰影也只算到這裡
const REACH = 46;
// 太陽與陰影的貼圖放在地球與星空用不到的地方
const SHADOW_UNIT = 3;
const SUN_COLOR: Vector = [1, 0.97, 0.92];

export interface StandFrame {
  view: StandView;
  camera: StandCamera;
  // 那一刻的毫秒數，決定地球轉到哪一面
  time: number;
}

export interface StandRenderer extends LiveRenderer {
  draw: (frame: StandFrame) => void;
}

/** 建立站在月面上看到的畫面；無法繪製時為 null */
export async function createStandRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<StandRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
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
  const globe = createEarthPainter(gl, day, night);
  const programs = [
    createProgram(gl, STAR_VERTEX, STAR_FRAGMENT),
    createProgram(gl, GROUND_VERTEX, GROUND_FRAGMENT),
    createProgram(gl, SHADOW_VERTEX, SHADOW_FRAGMENT),
  ];
  const all = [deepSky, painter, globe].flatMap((part) => part.programs).concat(programs);
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = deepSky.setUp();
  const startFrame = painter.setUp();
  const drawEarth = globe.setUp();
  const [star, ground, shadow] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...(["uAxes", "uUnit", "uFocal", "uSun", "uColor", "uRadius", "uLevel"] as const),
      ...(["uShadowAxes", "uEye", "uReach", "uShadow", "uExposure", "uKind"] as const),
      ...(["uDark", "uLight", "uAmbient"] as const),
    ]),
  }));
  const emptyArray = gl.createVertexArray();
  const drawShadow = createShadowMap(gl, SHADOW_UNIT);
  const shape = { ...MOON_GROUND, reach: REACH };
  const terrain = uploadMesh(gl, await createTerrain(shape));
  const rocks = uploadMesh(gl, await createRocks(shape));

  let maxPixelRatio = 2;
  return {
    draw({ view, camera, time }) {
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
      const light = getGroundLight(view);
      const from = getDirection(light.from);
      const shadowAxes = getShadowAxes(light.from);

      drawShadow(() => {
        gl.useProgram(shadow.program);
        gl.uniformMatrix3fv(shadow.uShadowAxes, false, shadowAxes);
        gl.uniform1f(shadow.uReach, REACH);
        drawShape(gl, rocks);
      });

      // 星空與地球用赤道座標：把當地的東、北、上換過去
      const skyAxes = [0, 3, 6].flatMap((start) =>
        [0, 1, 2].map((axis) =>
          view.basis.reduce((sum, side, index) => sum + axes[start + index] * side[axis], 0),
        ),
      );
      gl.viewport(0, 0, width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawSky({
        axes: skyAxes,
        center: [0, 0],
        unit,
        focal,
        ratio,
        // 太陽出來時眼睛適應了亮的月面，星星變暗
        glow: view.sun.altitude > 0 ? 0.3 : 0.6,
      });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // 太陽比地球遠，先畫；月食時地球會遮住它
      gl.useProgram(star.program);
      gl.uniformMatrix3fv(star.uAxes, false, axes);
      gl.uniform2fv(star.uUnit, unit);
      gl.uniform1f(star.uFocal, focal);
      gl.uniform3fv(star.uSun, getDirection(view.sun));
      gl.uniform3fv(star.uColor, SUN_COLOR);
      gl.uniform1f(star.uRadius, SUN_RADIUS * DEGREE);
      gl.uniform1f(star.uLevel, 1);
      gl.bindVertexArray(emptyArray);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const frame = {
        camera: {
          axes: skyAxes,
          position: view.position,
          field: camera.field,
          center: [0, 0] as [number, number],
        },
        width: clientWidth,
        height: clientHeight,
        ratio,
      };
      drawEarth({
        ...frame,
        pen: startFrame(frame),
        sun: view.toSun,
        spin: getSiderealAngle(time) % 360,
        gain: getEarthGain(camera),
      });

      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(ground.program);
      gl.uniformMatrix3fv(ground.uAxes, false, axes);
      gl.uniformMatrix3fv(ground.uShadowAxes, false, shadowAxes);
      gl.uniform2fv(ground.uUnit, unit);
      gl.uniform1f(ground.uFocal, focal);
      gl.uniform3f(ground.uEye, 0, 0, EYE_HEIGHT);
      gl.uniform1f(ground.uReach, REACH);
      gl.uniform3fv(ground.uSun, from);
      gl.uniform3fv(ground.uColor, light.color);
      gl.uniform3f(ground.uAmbient, 0.014, 0.015, 0.018);
      gl.uniform3fv(ground.uDark, MOON_GROUND.dark);
      gl.uniform3fv(ground.uLight, MOON_GROUND.light);
      gl.uniform1i(ground.uShadow, SHADOW_UNIT);
      gl.uniform1f(ground.uRadius, light.radius * DEGREE);
      gl.uniform1f(ground.uExposure, light.exposure);
      gl.uniform1f(ground.uLevel, 1);
      gl.uniform1i(ground.uKind, 1);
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
