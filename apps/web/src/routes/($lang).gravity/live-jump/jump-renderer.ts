import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { createCloudSea } from "@/lib/live-surface/cloud-sea";
import {
  createShadowMap,
  drawShape,
  type Shape,
  uploadMesh,
} from "@/lib/live-surface/ground-buffers";
import {
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  SHADOW_FRAGMENT,
  SHADOW_VERTEX,
  STAR_FRAGMENT,
  STAR_VERTEX,
} from "@/lib/live-surface/surface-shaders";
import { createRocks, createTerrain } from "@/lib/live-surface/terrain";
import { getAxes, getDirection, getShadowAxes } from "@/lib/live-surface/view";
import type { WorldId } from "@/lib/physics/gravity";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { type Color, type ColoredLimb, createFigure } from "./figure";
import {
  EARTH_X,
  EYE,
  getFocal,
  type JumpMotion,
  LOOK,
  REACH,
  SCENES,
  WORLD_X,
} from "./jump-scene";
import { getLimbs, type Limb } from "./pose";
import { createSky } from "./sky";

const DEGREE = Math.PI / 180;
const SKIN: Color = [0.5, 0.33, 0.23];
const HAIR: Color = [0.02, 0.014, 0.01];
const TROUSERS: Color = [0.06, 0.08, 0.13];
const SHOES: Color = [0.5, 0.5, 0.5];
// 受地球重力的人穿黃色，和下方圖表的地球同色
const SHIRTS = { world: [0.78, 0.8, 0.84] as Color, earth: [0.86, 0.47, 0.06] as Color };
// 雲海上的平台：三根粗的長柱，是假想的
const PLATFORM: ColoredLimb[] = [-0.5, 0, 0.5].map((y) => ({
  from: [-1.75, y, -0.17, 0.17],
  to: [1.75, y, -0.17, 0.17],
  color: [0.16, 0.18, 0.22],
}));

export interface JumpView {
  world: WorldId;
  motion: JumpMotion;
  earthMotion: JumpMotion;
  // 整個畫面的亮度，換星球時先變暗再變亮
  level: number;
}

export interface JumpRenderer extends LiveRenderer {
  // 這個星球是否可以畫了；第一次問到時開始計算，約需零點幾秒
  isReady: (world: WorldId) => boolean;
  draw: (view: JumpView) => void;
}

const colorLimbs = (limbs: Limb[], shirt: Color): ColoredLimb[] => {
  const colors = { skin: SKIN, hair: HAIR, shirt, trousers: TROUSERS, shoes: SHOES };
  return limbs.map(({ from, to, part }) => ({ from, to, color: colors[part] }));
};

/** 建立站在各星球上跳的畫面；無法繪製時為 null */
export async function createJumpRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
  firstWorld: WorldId,
): Promise<JumpRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const [deepSky, sky] = await Promise.all([
    loadSkyAssets().then((assets) => createDeepSky(gl, assets)),
    createSky(gl),
  ]);
  const cloudSea = createCloudSea(gl);
  const figure = createFigure(gl);
  const programs = [
    createProgram(gl, STAR_VERTEX, STAR_FRAGMENT),
    createProgram(gl, GROUND_VERTEX, GROUND_FRAGMENT),
    createProgram(gl, SHADOW_VERTEX, SHADOW_FRAGMENT),
  ];
  const all = [deepSky, sky, cloudSea, figure].flatMap((part) => part.programs).concat(programs);
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawDeepSky = deepSky.setUp();
  const drawSky = sky.setUp();
  const people = figure.setUp();
  const [star, ground, shadow] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...(["uAxes", "uUnit", "uFocal", "uSun", "uColor", "uRadius", "uLevel"] as const),
      ...(["uShadowAxes", "uEye", "uReach", "uShadow", "uExposure", "uKind"] as const),
      ...(["uDark", "uLight", "uAmbient", "uHorizon", "uHaze"] as const),
    ]),
  }));
  const emptyArray = gl.createVertexArray();
  const drawShadow = createShadowMap(gl, 1);

  // 第一次用到某個星球時才計算，之後換回來不必重算
  const shapes = new Map<WorldId, Shape[]>();
  const building = new Set<WorldId>();
  let drawClouds: ReturnType<typeof cloudSea.setUp> | null = null;
  const build = async (world: WorldId) => {
    if (building.has(world)) return;
    building.add(world);
    const shape = SCENES[world].ground;
    if (shape) {
      const meshes = [await createTerrain(shape), await createRocks(shape)];
      shapes.set(
        world,
        meshes.map((mesh) => uploadMesh(gl, mesh)),
      );
    } else {
      drawClouds ??= cloudSea.setUp();
      shapes.set(world, []);
    }
  };
  await build(firstWorld);

  const axes = getAxes(LOOK);
  let maxPixelRatio = 2;
  let drawn = "";

  return {
    isReady(world) {
      void build(world);
      return shapes.has(world);
    },
    draw(view) {
      const { clientWidth, clientHeight } = canvas;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const key = [JSON.stringify(view), ratio, clientWidth, clientHeight].join();
      // 停著的時候畫面不會變，不必重畫
      if (key === drawn || clientWidth === 0) return;
      drawn = key;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const { world, motion, earthMotion, level } = view;
      const scene = SCENES[world];
      const parts = shapes.get(world)!;
      const sun = getDirection(scene.sun);
      const shadowAxes = getShadowAxes(scene.sun);
      const focal = getFocal(clientHeight);
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      const radius = scene.sun.radius * DEGREE;

      people.update([
        ...colorLimbs(getLimbs(motion, WORLD_X), SHIRTS.world),
        ...colorLimbs(getLimbs(earthMotion, EARTH_X), SHIRTS.earth),
        ...(scene.cloud ? PLATFORM : []),
      ]);
      drawShadow(() => {
        if (parts.length > 0) {
          gl.useProgram(shadow.program);
          gl.uniformMatrix3fv(shadow.uShadowAxes, false, shadowAxes);
          gl.uniform1f(shadow.uReach, REACH);
          drawShape(gl, parts[1]);
        }
        gl.useProgram(people.shadow.program);
        gl.uniformMatrix3fv(people.shadow.uShadowAxes, false, shadowAxes);
        gl.uniform1f(people.shadow.uReach, REACH);
        people.draw();
      });

      gl.viewport(0, 0, width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (scene.sky?.density !== 1) {
        // 換星球時星星由暗到亮依序消失，再依序出現
        const faintest = level < 1 ? 9 * level - 2 : undefined;
        drawDeepSky({ axes, center: [0, 0], unit, focal, ratio, glow: 0.45 * level, faintest });
      }
      drawSky({ scene, axes, unit, focal, level });

      if (!scene.sun.isHidden) {
        gl.useProgram(star.program);
        gl.uniformMatrix3fv(star.uAxes, false, axes);
        gl.uniform2fv(star.uUnit, unit);
        gl.uniform1f(star.uFocal, focal);
        gl.uniform3fv(star.uSun, sun);
        gl.uniform3fv(star.uColor, scene.sunlight);
        gl.uniform1f(star.uRadius, radius);
        gl.uniform1f(star.uLevel, level);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(emptyArray);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      if (scene.cloud) {
        drawClouds!({
          axes,
          focal,
          sun,
          exposure: scene.exposure,
          level,
          color: scene.sunlight,
          tint: scene.cloud,
        });
      }

      const shared = scene.ground ? [ground, people.figure] : [people.figure];
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      for (const uniforms of shared) {
        gl.useProgram(uniforms.program);
        gl.uniformMatrix3fv(uniforms.uAxes, false, axes);
        gl.uniformMatrix3fv(uniforms.uShadowAxes, false, shadowAxes);
        gl.uniform2fv(uniforms.uUnit, unit);
        gl.uniform1f(uniforms.uFocal, focal);
        gl.uniform3fv(uniforms.uEye, EYE);
        gl.uniform1f(uniforms.uReach, REACH);
        gl.uniform3fv(uniforms.uSun, sun);
        gl.uniform3fv(uniforms.uColor, scene.sunlight);
        gl.uniform3fv(uniforms.uAmbient, scene.ambient);
        gl.uniform1i(uniforms.uShadow, 1);
        gl.uniform1f(uniforms.uRadius, radius);
        gl.uniform1f(uniforms.uExposure, scene.exposure);
        gl.uniform1f(uniforms.uLevel, level);
      }
      people.draw();
      if (scene.ground) {
        const { kind, dark, light } = scene.ground;
        gl.useProgram(ground.program);
        gl.uniform3fv(ground.uDark, dark);
        gl.uniform3fv(ground.uLight, light);
        gl.uniform3fv(ground.uHorizon, scene.sky?.horizon ?? [0, 0, 0]);
        gl.uniform1f(ground.uHaze, scene.haze);
        gl.uniform1i(ground.uKind, kind === "rock" ? 1 : 2);
        for (const part of parts) drawShape(gl, part);
      }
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
