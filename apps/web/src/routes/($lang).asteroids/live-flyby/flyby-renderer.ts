import dayUrl from "@/assets/earth/day.webp";
import nightUrl from "@/assets/earth/night.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createDeepSky, createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import type { GeoPoint } from "@/lib/webgl/globe-view";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";
import { createSpacePainter } from "@/lib/webgl/space-painter";

import {
  EARTH_RADIUS,
  getApophisPosition,
  getCamera,
  getEarthAxes,
  getMoonPosition,
  getPath,
  getRingPoints,
  getRockPlace,
  getRockSpin,
  isBehindEarth,
  project,
  SUN,
  toEarthFixed,
  toEarthRadii,
  type Vector,
  type ViewMode,
} from "./flyby-scene";
import {
  EARTH_FRAGMENT,
  MOON_FRAGMENT,
  ROCK_FRAGMENT,
  ROCK_VERTEX,
  SCREEN_VERTEX,
} from "./flyby-shaders";
import { createRock, ROCK_STRIDE } from "./rock-mesh";

const DEGREE = Math.PI / 180;
const MOON_RADIUS = 1737.4;
const SUN_ANGLE = 0.2666;
const PATH_COLOR: [number, number, number] = [1, 0.72, 0.34];
// 鏡頭離石頭幾倍的石頭半徑
const ROCK_DISTANCE = 6;

export interface FlybyFrame {
  mode: ViewMode;
  time: number;
  turn: GeoPoint;
}

export interface FlybyRenderer extends LiveRenderer {
  draw: (view: FlybyFrame) => void;
}

const dot = (a: readonly number[], b: readonly number[]) =>
  a.reduce((sum, value, axis) => sum + value * b[axis], 0);
const normalize = (vector: number[]) => {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length);
};

/** 建立掠過地球的畫面；無法繪製時為 null */
export async function createFlybyRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<FlybyRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const [{ vertices, indices }, sky, day, night] = await Promise.all([
    createRock(),
    loadSkyAssets(),
    loadImage(dayUrl),
    loadImage(nightUrl),
  ]);
  const deepSky = createDeepSky(gl, sky);
  const painter = createSpacePainter(gl);
  const programs = [
    createProgram(gl, SCREEN_VERTEX, MOON_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, EARTH_FRAGMENT),
    createProgram(gl, ROCK_VERTEX, ROCK_FRAGMENT),
  ];
  const all = [...deepSky.programs, ...painter.programs, ...programs];
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = deepSky.setUp();
  const startFrame = painter.setUp();
  const screen = ["uCenter", "uUnit", "uRatio"] as const;
  const spot = [...screen, "uSpot", "uSize"] as const;
  const [moon, earth, rock] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...spot,
      ...([
        "uLight",
        "uView",
        "uFace",
        "uAxes",
        "uPosition",
        "uFocal",
        "uFront",
        "uSun",
        "uHalfway",
      ] as const),
      ...(["uDay", "uNight", "uPixels", "uTexels", "uNightLevel", "uColor"] as const),
      ...(["uSpin", "uDistance", "uEarth", "uEarthLight"] as const),
    ]),
  }));
  const textures = [day, night].map((image) => createSurfaceTexture(gl, image, gl.REPEAT));
  gl.useProgram(earth.program);
  gl.uniform1i(earth.uDay, 0);
  gl.uniform1i(earth.uNight, 1);
  gl.uniform1f(earth.uNightLevel, Math.log2(night.width / day.width));

  const rockArray = gl.createVertexArray();
  gl.bindVertexArray(rockArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (const [index, size, offset] of [
    [0, 3, 0],
    [1, 3, 3],
    [2, 1, 6],
  ]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, ROCK_STRIDE * 4, offset * 4);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  const path = getPath();
  const ring = getRingPoints();
  let maxPixelRatio = 2;
  let drawn = "";

  return {
    draw({ mode, time, turn }) {
      const { clientWidth, clientHeight } = canvas;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const next = [
        mode,
        time,
        turn.latitude,
        turn.longitude,
        ratio,
        clientWidth,
        clientHeight,
      ].join();
      // 停著的時候畫面不會變，不必重畫
      if (next === drawn || clientWidth === 0) return;
      drawn = next;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const aspect = clientWidth / clientHeight;
      const camera = getCamera(mode, time, turn, aspect);
      const focal = clientHeight / 2 / Math.tan((camera.field / 2) * DEGREE);
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      // 鏡頭正對的方向在畫面上的位置（CSS 像素，由左下角起算）
      const front: [number, number] = [
        ((camera.center[0] + 1) / 2) * clientWidth,
        ((camera.center[1] + 1) / 2) * clientHeight,
      ];
      const toward = camera.axes.slice(6) as Vector;
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawSky({ axes: camera.axes, center: camera.center, unit, focal, ratio, glow: 0.45 });

      const use = (target: typeof moon) => {
        gl.useProgram(target.program);
        gl.uniform2fv(target.uUnit, unit);
        gl.uniform1f(target.uRatio, ratio);
      };
      const pen = startFrame({ camera, width: clientWidth, height: clientHeight, ratio });

      // 太陽遠在 1.5 億公里外
      const sunSpot = pen.getSpot(toEarthRadii(SUN.map((value) => value * 1.496e8) as Vector));
      if (sunSpot) pen.drawSun(sunSpot, focal * Math.tan(SUN_ANGLE * DEGREE));

      const moonAt = getMoonPosition(time);
      const moonSpot = pen.getSpot(toEarthRadii(moonAt));
      if (moonSpot && !isBehindEarth(moonAt, camera)) {
        const depth = project(moonAt, camera, aspect)!.depth;
        const size = Math.max(1.5, (focal * MOON_RADIUS) / EARTH_RADIUS / depth);
        use(moon);
        gl.uniform2fv(moon.uSpot, moonSpot);
        gl.uniform1f(moon.uSize, size);
        gl.uniform3f(
          moon.uLight,
          dot(SUN, camera.axes.slice(0, 3)),
          dot(SUN, camera.axes.slice(3, 6)),
          dot(SUN, toward),
        );
        pen.fill(moonSpot, size + 2);
      }

      const drawEarth = () => {
        const face = getEarthAxes(camera.position);
        const distance = Math.hypot(...camera.position);
        const pixels = (focal / Math.sqrt(distance ** 2 - 1)) * ratio;
        use(earth);
        gl.uniform2fv(earth.uFront, front);
        gl.uniformMatrix3fv(earth.uView, false, camera.axes);
        gl.uniformMatrix3fv(earth.uFace, false, face.flat());
        gl.uniformMatrix3fv(
          earth.uAxes,
          false,
          face.flatMap((axis) => toEarthFixed(axis, time)),
        );
        gl.uniform3fv(earth.uPosition, camera.position);
        gl.uniform1f(earth.uFocal, focal);
        gl.uniform3fv(earth.uSun, toEarthFixed(SUN, time));
        gl.uniform3fv(
          earth.uHalfway,
          toEarthFixed(normalize(SUN.map((value, axis) => value + face[2][axis])) as Vector, time),
        );
        gl.uniform1f(earth.uPixels, pixels);
        gl.uniform1f(earth.uTexels, day.width / (2 * Math.PI * pixels));
        for (const [index, texture] of textures.entries()) {
          gl.activeTexture(gl.TEXTURE0 + index);
          gl.bindTexture(gl.TEXTURE_2D, texture);
        }
        const spot = pen.getSpot([0, 0, 0]);
        if (spot) {
          // 光暈在 1.4 倍半徑處消失；轉頭時地球偏離中心，透視會把它拉長
          const away = Math.hypot(spot[0] - front[0], spot[1] - front[1]);
          const edge = Math.atan(away / focal) + Math.atan((1.5 * pixels) / ratio / focal);
          const reach = edge < 1.4 ? focal * Math.tan(edge) - away : clientWidth * 9;
          pen.fill(spot, reach + 8);
        }
        gl.activeTexture(gl.TEXTURE0);
      };

      const drawPath = () => {
        const now = getApophisPosition(time);
        const passed = path.filter((point) => point.time <= time).map(({ at }) => at);
        const coming = path.slice(passed.length).map(({ at }) => at);
        const draw = (
          points: Vector[],
          color: [number, number, number],
          getLevel: (index: number) => number,
        ) =>
          pen.drawLine(points.map(toEarthRadii), color, (index) =>
            isBehindEarth(points[index], camera) ? 0 : getLevel(index),
          );
        draw(ring, [0.42, 0.62, 0.95], () => 0.5);
        draw([now, ...coming], PATH_COLOR, () => 0.3);
        draw(
          [...passed, now],
          PATH_COLOR,
          (index) => 0.25 + 0.75 * (index / (passed.length + 1)) ** 3,
        );
        const spot = pen.getSpot(toEarthRadii(now));
        if (spot && !isBehindEarth(now, camera)) pen.drawDot(spot, 5, [1, 0.8, 0.42]);
      };

      const drawRock = () => {
        const { center, scale } = getRockPlace(aspect);
        const earthDirection = normalize(getApophisPosition(time).map((value) => -value));
        // 地球照到太陽的那一面有多少朝著這裡
        const phase = (1 - dot(earthDirection, SUN)) / 2;
        const apparent = EARTH_RADIUS / Math.hypot(...getApophisPosition(time));
        use(rock);
        gl.uniform2fv(rock.uCenter, center);
        gl.uniformMatrix3fv(rock.uView, false, camera.axes);
        gl.uniformMatrix3fv(rock.uSpin, false, getRockSpin(time));
        gl.uniform1f(rock.uFocal, focal * scale);
        gl.uniform1f(rock.uDistance, ROCK_DISTANCE);
        gl.uniform3fv(rock.uSun, SUN);
        gl.uniform3fv(rock.uEarth, earthDirection);
        gl.uniform1f(rock.uEarthLight, 2.2 * phase * (apparent / 0.168) ** 2);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(rockArray);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0);
      };

      drawEarth();
      if (mode === "far") drawPath();
      else drawRock();
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
