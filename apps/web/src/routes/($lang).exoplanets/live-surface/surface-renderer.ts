import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { createCloudSea } from "./cloud-sea";
import {
  getAxes,
  getCloudColor,
  getDirection,
  getExposure,
  getFocal,
  getStarColor,
  getStarLook,
  type Look,
  SUN_RADIUS,
  type SurfaceKind,
  type Vector,
} from "./surface-scene";
import {
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  SHADOW_FRAGMENT,
  SHADOW_VERTEX,
  STAR_FRAGMENT,
  STAR_VERTEX,
} from "./surface-shaders";
import { createRocks, createTerrain, type Mesh, ROCK_REACH, TERRAIN_STRIDE } from "./terrain";

const DEGREE = Math.PI / 180;
const SHADOW_SIZE = 2048;
const KINDS: SurfaceKind[] = ["lava", "rock", "ice"];
// 眼睛離地面多高（公尺）
const EYE_HEIGHT = 1.7;

export interface SurfaceView {
  look: Look;
  kind: SurfaceKind;
  // 從地球看到的太陽 = 1；不知道恆星多大時為 null，只畫星空與地面
  starSize: number | null;
  temperature: number;
  starlight: number;
  // 整個畫面的亮度，換地面時先變暗再變亮
  level: number;
}

export interface SurfaceRenderer extends LiveRenderer {
  // 這種地面是否可以畫了；第一次問到時開始計算，約需零點幾秒
  isReady: (kind: SurfaceKind) => boolean;
  draw: (view: SurfaceView) => void;
}

/** 建立站在行星上的畫面；無法繪製時為 null */
export async function createSurfaceRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
  firstKind: SurfaceKind,
): Promise<SurfaceRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const deepSky = createDeepSky(gl, await loadSkyAssets());
  const cloudSea = createCloudSea(gl);
  const programs = [
    createProgram(gl, STAR_VERTEX, STAR_FRAGMENT),
    createProgram(gl, GROUND_VERTEX, GROUND_FRAGMENT),
    createProgram(gl, SHADOW_VERTEX, SHADOW_FRAGMENT),
  ];
  const all = [...deepSky.programs, ...cloudSea.programs, ...programs];
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = deepSky.setUp();
  const [star, ground, shadow] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...(["uAxes", "uUnit", "uFocal", "uSun", "uColor", "uRadius", "uLevel"] as const),
      ...(["uShadowAxes", "uEye", "uReach", "uShadow", "uExposure", "uKind"] as const),
    ]),
  }));
  const emptyArray = gl.createVertexArray();

  const shadowMap = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, shadowMap);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
    gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
  }
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  }
  gl.activeTexture(gl.TEXTURE0);
  const shadowBuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowMap, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const upload = ({ vertices, indices }: Mesh) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    for (const index of [0, 1]) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, 3, gl.FLOAT, false, TERRAIN_STRIDE * 4, index * 12);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { array, count: indices.length };
  };
  type Shape = ReturnType<typeof upload>;
  // 第一次用到某種地面時才計算，之後換回來不必重算
  const shapes = new Map<SurfaceKind, Shape[]>();
  const building = new Set<SurfaceKind>();
  let drawClouds: ReturnType<typeof cloudSea.setUp> | null = null;
  const build = async (kind: SurfaceKind) => {
    if (kind === "cloud") {
      drawClouds ??= cloudSea.setUp();
      return;
    }
    if (kind === "none" || building.has(kind)) return;
    building.add(kind);
    shapes.set(kind, [upload(await createTerrain(kind)), upload(await createRocks(kind))]);
  };
  await build(firstKind);

  const drawShape = ({ array, count }: Shape) => {
    gl.bindVertexArray(array);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
  };

  /** 從恆星的方向看地面：右方、上方與朝向恆星的方向 */
  const getShadowAxes = (azimuth: number, altitude: number) => {
    const [x, y, z] = getDirection({ azimuth, altitude });
    const flat = Math.hypot(x, y);
    return [y / flat, -x / flat, 0, (-x * z) / flat, (-y * z) / flat, flat, x, y, z];
  };

  let maxPixelRatio = 2;
  let drawn = "";
  let shaded = "";

  return {
    isReady(kind) {
      void build(kind);
      return kind === "cloud" || kind === "none" || shapes.has(kind);
    },
    draw({ look, kind, starSize, temperature, starlight, level }) {
      const { clientWidth, clientHeight } = canvas;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const next = [look.azimuth, look.altitude, kind, starSize, temperature, starlight, level];
      const key = [...next, ratio, clientWidth, clientHeight].join();
      // 停著的時候畫面不會變，不必重畫
      if (key === drawn || clientWidth === 0) return;
      drawn = key;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const starLook = getStarLook(starSize ?? 1, clientWidth / clientHeight > 1.4);
      const sun = getDirection(starLook);
      const color = getStarColor(temperature);
      // 眼睛會適應顏色，地面比恆星本身白一些
      const tint = color.map((value) => 0.3 + 0.7 * value) as Vector;
      const radius = SUN_RADIUS * DEGREE * (starSize ?? 1);
      const exposure = starSize === null ? 0.3 : getExposure(starlight);
      const shadowAxes = getShadowAxes(starLook.azimuth, starLook.altitude);
      // 雲海與不知道大小的行星沒有地面的形狀
      const parts = shapes.get(kind) ?? [];

      const shadowKey = [kind, starLook.azimuth, starLook.altitude].join();
      if (parts.length > 0 && shadowKey !== shaded) {
        shaded = shadowKey;
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
        gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(shadow.program);
        gl.uniformMatrix3fv(shadow.uShadowAxes, false, shadowAxes);
        gl.uniform1f(shadow.uReach, ROCK_REACH);
        drawShape(parts[1]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      const axes = getAxes(look);
      const focal = getFocal(clientHeight);
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawSky({ axes, center: [0, 0], unit, focal, ratio, glow: 0.5 * level });

      if (starSize !== null) {
        gl.useProgram(star.program);
        gl.uniformMatrix3fv(star.uAxes, false, axes);
        gl.uniform2fv(star.uUnit, unit);
        gl.uniform1f(star.uFocal, focal);
        gl.uniform3fv(star.uSun, sun);
        gl.uniform3fv(star.uColor, color);
        gl.uniform1f(star.uRadius, radius);
        gl.uniform1f(star.uLevel, level);
        gl.bindVertexArray(emptyArray);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      if (kind === "cloud") {
        drawClouds!({
          axes,
          focal,
          sun,
          exposure,
          level,
          color: tint,
          tint: getCloudColor(starlight),
        });
        return;
      }

      gl.useProgram(ground.program);
      gl.uniformMatrix3fv(ground.uAxes, false, axes);
      gl.uniformMatrix3fv(ground.uShadowAxes, false, shadowAxes);
      gl.uniform2fv(ground.uUnit, unit);
      gl.uniform1f(ground.uFocal, focal);
      gl.uniform1f(ground.uEye, EYE_HEIGHT);
      gl.uniform1f(ground.uReach, ROCK_REACH);
      gl.uniform3fv(ground.uSun, sun);
      gl.uniform3fv(ground.uColor, tint);
      gl.uniform1i(ground.uShadow, 1);
      gl.uniform1f(ground.uRadius, radius);
      gl.uniform1f(ground.uExposure, exposure);
      gl.uniform1f(ground.uLevel, level);
      gl.uniform1i(ground.uKind, KINDS.indexOf(kind));
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      for (const part of parts) drawShape(part);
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
