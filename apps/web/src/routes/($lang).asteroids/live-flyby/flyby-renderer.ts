import dayUrl from "@/assets/earth/day.webp";
import nightUrl from "@/assets/earth/night.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createDeepSky, createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import type { GeoPoint } from "@/lib/webgl/globe-view";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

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
  type Vector,
  type ViewMode,
} from "./flyby-scene";
import {
  DOT_FRAGMENT,
  EARTH_FRAGMENT,
  LINE_FRAGMENT,
  LINE_VERTEX,
  MOON_FRAGMENT,
  ROCK_FRAGMENT,
  ROCK_VERTEX,
  SCREEN_VERTEX,
  SUN_FRAGMENT,
} from "./flyby-shaders";
import { createRock, ROCK_STRIDE } from "./rock-mesh";

const DEGREE = Math.PI / 180;
const MOON_RADIUS = 1737.4;
const SUN_ANGLE = 0.2666;
// 從遠處看時線有多寬（CSS 像素）
const LINE_WIDTH = 2.4;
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
  const programs = [
    createProgram(gl, SCREEN_VERTEX, SUN_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, MOON_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, EARTH_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, DOT_FRAGMENT),
    createProgram(gl, LINE_VERTEX, LINE_FRAGMENT),
    createProgram(gl, ROCK_VERTEX, ROCK_FRAGMENT),
  ];
  const all = [...deepSky.programs, ...programs];
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = deepSky.setUp();
  const screen = ["uCenter", "uUnit", "uRatio"] as const;
  const spot = [...screen, "uSpot", "uSize"] as const;
  const [sun, moon, earth, marker, line, rock] = programs.map((program) => ({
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

  const emptyArray = gl.createVertexArray();
  const lineArray = gl.createVertexArray();
  const lineBuffer = gl.createBuffer();
  gl.bindVertexArray(lineArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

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
      const toward = camera.axes.slice(6) as Vector;
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawSky({ axes: camera.axes, center: camera.center, unit, focal, ratio, glow: 0.45 });

      const use = (target: typeof sun) => {
        gl.useProgram(target.program);
        gl.uniform2fv(target.uCenter, camera.center);
        gl.uniform2fv(target.uUnit, unit);
        gl.uniform1f(target.uRatio, ratio);
      };
      /** 換成離畫面上地球中心的距離（CSS 像素） */
      const toSpot = ({ x, y }: { x: number; y: number }): [number, number] => [
        (x - camera.center[0]) / unit[0],
        (y - camera.center[1]) / unit[1],
      ];
      /** 只畫中心周圍的正方形 */
      const fill = ([x, y]: [number, number], reach: number) => {
        const left = ((camera.center[0] + 1) / unit[0] + x - reach) * ratio;
        const bottom = ((camera.center[1] + 1) / unit[1] + y - reach) * ratio;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(
          Math.floor(left),
          Math.floor(bottom),
          ...([2, 2].map((side) => Math.ceil(side * reach * ratio)) as [number, number]),
        );
        gl.bindVertexArray(emptyArray);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
      };

      // 太陽遠在 1.5 億公里外
      const sunSpot = project(SUN.map((value) => value * 1.496e8) as Vector, camera, aspect);
      if (sunSpot) {
        const size = focal * Math.tan(SUN_ANGLE * DEGREE);
        use(sun);
        gl.uniform2fv(sun.uSpot, toSpot(sunSpot));
        gl.uniform1f(sun.uSize, size);
        gl.bindVertexArray(emptyArray);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      const moonAt = getMoonPosition(time);
      const moonSpot = project(moonAt, camera, aspect);
      if (moonSpot && !isBehindEarth(moonAt, camera)) {
        const size = Math.max(1.5, (focal * MOON_RADIUS) / EARTH_RADIUS / moonSpot.depth);
        use(moon);
        gl.uniform2fv(moon.uSpot, toSpot(moonSpot));
        gl.uniform1f(moon.uSize, size);
        gl.uniform3f(
          moon.uLight,
          dot(SUN, camera.axes.slice(0, 3)),
          dot(SUN, camera.axes.slice(3, 6)),
          dot(SUN, toward),
        );
        fill(toSpot(moonSpot), size + 2);
      }

      const drawEarth = () => {
        const face = getEarthAxes(camera.position);
        const distance = Math.hypot(...camera.position);
        const pixels = (focal / Math.sqrt(distance ** 2 - 1)) * ratio;
        use(earth);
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
        const middle = project([0, 0, 0], camera, aspect);
        if (middle) {
          // 光暈在 1.4 倍半徑處消失；轉頭時地球偏離中心，透視會把它拉長
          const spot = toSpot(middle);
          const away = Math.hypot(...spot);
          const edge = Math.atan(away / focal) + Math.atan((1.5 * pixels) / ratio / focal);
          const reach = edge < 1.4 ? focal * Math.tan(edge) - away : clientWidth * 9;
          fill(spot, reach + 8);
        }
        gl.activeTexture(gl.TEXTURE0);
      };

      const drawPath = () => {
        const now = getApophisPosition(time);
        const passed = path.filter((point) => point.time <= time).map(({ at }) => at);
        const coming = path.slice(passed.length).map(({ at }) => at);
        use(line);
        drawLine(ring, () => 0.5, [0.42, 0.62, 0.95]);
        drawLine([now, ...coming], () => 0.3, [1, 0.72, 0.34]);
        drawLine(
          [...passed, now],
          (index, count) => 0.25 + 0.75 * (index / count) ** 3,
          [1, 0.72, 0.34],
        );
        const nowSpot = project(now, camera, aspect);
        if (nowSpot && !isBehindEarth(now, camera)) {
          use(marker);
          gl.uniform2fv(marker.uSpot, toSpot(nowSpot));
          gl.uniform1f(marker.uSize, 5);
          fill(toSpot(nowSpot), 30);
        }
      };

      /** 每一段畫成有寬度的長方形；被地球擋住的地方不畫 */
      const drawLine = (
        points: Vector[],
        getLevel: (index: number, count: number) => number,
        color: [number, number, number],
      ) => {
        const strip: number[] = [];
        const spots = points.map((point) => project(point, camera, aspect));
        for (const [index, at] of spots.entries()) {
          const before = spots[Math.max(0, index - 1)];
          const after = spots[Math.min(spots.length - 1, index + 1)];
          if (!at || !before || !after) continue;
          const [dx, dy] = [(after.x - before.x) / unit[0], (after.y - before.y) / unit[1]];
          const length = Math.hypot(dx, dy) || 1;
          const level = isBehindEarth(points[index], camera) ? 0 : getLevel(index, spots.length);
          const side = [
            (-dy / length) * LINE_WIDTH * unit[0],
            (dx / length) * LINE_WIDTH * unit[1],
          ];
          strip.push(at.x + side[0], at.y + side[1], level, 1);
          strip.push(at.x - side[0], at.y - side[1], level, -1);
        }
        gl.useProgram(line.program);
        gl.uniform3fv(line.uColor, color);
        gl.bindVertexArray(lineArray);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, strip.length / 4);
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
