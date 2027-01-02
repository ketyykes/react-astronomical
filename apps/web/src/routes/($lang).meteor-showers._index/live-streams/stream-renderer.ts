import dayUrl from "@/assets/earth/day.webp";
import nightUrl from "@/assets/earth/night.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { getSiderealAngle } from "@/lib/astronomy/iss-track";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { createRandom } from "@/lib/random";
import { createEarthPainter } from "@/lib/webgl/earth-painter";
import type { GeoPoint } from "@/lib/webgl/globe-view";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";
import { createSpacePainter } from "@/lib/webgl/space-painter";

import { STREAM_IDS, STREAM_ORBITS, type StreamId } from "./stream-orbits";
import {
  cross,
  getCamera,
  getCrossing,
  getEarthCamera,
  getOrbits,
  getPlanets,
  getStreamTable,
  getSunDirection,
  type OrbitPlanetId,
  type Vector,
  type ViewMode,
} from "./stream-scene";
import { DUST_FRAGMENT, DUST_VERTEX, STREAK_FRAGMENT, STREAK_VERTEX } from "./stream-shaders";

const DEGREE = Math.PI / 180;
const DAY = 86_400_000;
// 在 1 AU 看到的太陽半徑（度）
const SUN_ANGLE = 0.2666;
// 每條塵埃帶的顆粒數；沒有亮起來的只畫一部分
const DUST_COUNT = 16000;
const QUIET_COUNT = 5000;
const STREAK_COUNT = 1500;
/** 從地球旁邊看時，比實際快幾倍 */
const SPEED_UP = 130;
const EARTH_RADIUS = 6378.137;

// 顏色取自行星本身的樣子，只是示意
const PLANET_COLORS: Record<OrbitPlanetId, Vector> = {
  mercury: [0.62, 0.6, 0.58],
  venus: [0.95, 0.78, 0.48],
  earth: [0.42, 0.68, 1],
  mars: [1, 0.5, 0.3],
  jupiter: [0.92, 0.74, 0.56],
};
const DUST_COLOR: Vector = [1, 0.74, 0.42];

export interface StreamFrame {
  mode: ViewMode;
  time: number;
  // 亮起來的塵埃帶，以及有多亮（0–1）
  stream: StreamId;
  activity: number;
  // 從地球旁邊看時，塵埃已經飛了幾秒
  flowed: number;
  turn: GeoPoint;
}

export interface StreamRenderer extends LiveRenderer {
  draw: (frame: StreamFrame) => void;
}

/** 常態分布的亂數，中間密、外面疏 */
const getSpread = (random: () => number) => (random() + random() + random() - 1.5) * 1.6;

/** 建立塵埃帶的畫面；無法繪製時為 null */
export async function createStreamRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<StreamRenderer | null> {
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
    createProgram(gl, DUST_VERTEX, DUST_FRAGMENT),
    createProgram(gl, STREAK_VERTEX, STREAK_FRAGMENT),
  ];
  const all = [...deepSky.programs, ...painter.programs, ...globe.programs, ...programs];
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = deepSky.setUp();
  const startFrame = painter.setUp();
  const drawEarth = globe.setUp();
  const [dust, streak] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...(["uAxes", "uPosition", "uUnit", "uFocal", "uRatio", "uRow", "uPassed"] as const),
      ...(["uSpread", "uBright", "uSize", "uColor", "uTable"] as const),
      ...(["uCenter", "uRadiant", "uSide", "uRise", "uMoved", "uLength"] as const),
    ]),
  }));

  const random = createRandom(109);
  const dustArray = gl.createVertexArray();
  gl.bindVertexArray(dustArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    Float32Array.from({ length: DUST_COUNT * 4 }, (_, index) =>
      index % 4 === 0 ? random() : getSpread(random),
    ),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  const streakArray = gl.createVertexArray();
  gl.bindVertexArray(streakArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(
      Array.from({ length: STREAK_COUNT }, (_, index) => {
        // 三分之一會撞上地球，其餘從旁邊飛過
        const offset = index % 3 === 0 ? Math.sqrt(random()) : 1 + 3.4 * random();
        const turn = random() * 2 * Math.PI;
        const place = [random(), offset * Math.cos(turn), offset * Math.sin(turn)];
        return [...place, 0.35 + 0.65 * random() ** 2];
      }).flat(),
    ),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.bindVertexArray(null);

  const tables = STREAM_IDS.map((id) => ({ id, ...getStreamTable(id) }));
  const tableTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tableTexture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA32F,
    tables[0].points.length,
    tables.length,
    0,
    gl.RGBA,
    gl.FLOAT,
    new Float32Array(tables.flatMap(({ points }) => points.flatMap((point) => [...point, 1]))),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const orbits = getOrbits(Date.UTC(2027, 0, 1));
  let maxPixelRatio = 2;
  let drawn = "";

  return {
    draw({ mode, time, stream, activity, flowed, turn }) {
      const { clientWidth, clientHeight } = canvas;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const view = [mode, time, stream, activity, flowed, turn.latitude, turn.longitude];
      const next = view.concat(ratio, clientWidth, clientHeight).join();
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
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      if (mode === "far") drawFar();
      else drawNear();

      function start(camera: ReturnType<typeof getCamera>, glow: number) {
        const focal = clientHeight / 2 / Math.tan((camera.field / 2) * DEGREE);
        drawSky({ axes: camera.axes, center: camera.center, unit, focal, ratio, glow });
        const frame = { camera, width: clientWidth, height: clientHeight, ratio };
        return { focal, frame, pen: startFrame(frame) };
      }

      function use(target: typeof dust, camera: ReturnType<typeof getCamera>, focal: number) {
        gl!.useProgram(target.program);
        gl!.uniformMatrix3fv(target.uAxes, false, camera.axes);
        gl!.uniform3fv(target.uPosition, camera.position);
        gl!.uniform2fv(target.uUnit, unit);
        gl!.uniform1f(target.uFocal, focal);
      }

      function drawFar() {
        const camera = getCamera(time, turn, aspect);
        const { focal, pen } = start(camera, 0.3);
        for (const { id, points } of orbits) {
          const isEarth = id === "earth";
          pen.drawLine(points, PLANET_COLORS[id], () => (isEarth ? 0.75 : 0.28), isEarth ? 2 : 1.4);
        }
        for (const { id, points } of tables) {
          const level = id === stream ? 0.14 + 0.12 * activity : 0.14;
          pen.drawLine(
            points,
            DUST_COLOR,
            (index) => level * Math.max(0, 1 - Math.hypot(...points[index]) / 6),
            1.6,
          );
        }

        use(dust, camera, focal);
        gl!.uniform1f(dust.uRatio, ratio);
        gl!.uniform3fv(dust.uColor, DUST_COLOR);
        gl!.activeTexture(gl!.TEXTURE0);
        gl!.bindTexture(gl!.TEXTURE_2D, tableTexture);
        gl!.uniform1i(dust.uTable, 0);
        gl!.bindVertexArray(dustArray);
        for (const [row, { id, days }] of tables.entries()) {
          const light = id === stream ? activity : 0;
          // 一圈走得快的，同樣的顆粒擠在較短的路上，要畫少一點
          const quiet = Math.round(QUIET_COUNT * Math.min(1, days / 900));
          gl!.uniform1f(dust.uRow, row);
          gl!.uniform1f(dust.uPassed, (time / DAY / days) % 1);
          gl!.uniform1f(dust.uSpread, STREAM_ORBITS[id].spread);
          // 先畫一層又大又淡的當作薄霧，再畫顆粒
          gl!.uniform1f(dust.uSize, 11);
          gl!.uniform1f(dust.uBright, 0.045 + 0.1 * light);
          gl!.drawArrays(gl!.POINTS, 0, quiet);
          gl!.uniform1f(dust.uSize, 1.25);
          gl!.uniform1f(dust.uBright, 0.55 + 1.1 * light);
          gl!.drawArrays(gl!.POINTS, 0, quiet + Math.round((DUST_COUNT - quiet) * light));
        }

        const sunSpot = pen.getSpot([0, 0, 0]);
        if (sunSpot) pen.drawSun(sunSpot, 4, 1.7);
        for (const { id, at } of getPlanets(time)) {
          const spot = pen.getSpot(at);
          if (spot) pen.drawDot(spot, id === "earth" ? 5 : 2.2, PLANET_COLORS[id]);
        }
      }

      function drawNear() {
        const { radiant, speed } = getCrossing(stream, time);
        const sun = getSunDirection(time);
        const camera = getEarthCamera(radiant, sun, turn, aspect);
        const { focal, frame, pen } = start(camera, 0.45);
        // 太陽遠在兩萬多個地球半徑外
        const sunSpot = pen.getSpot(sun.map((value) => value * 23_455) as Vector);
        if (sunSpot) pen.drawSun(sunSpot, focal * Math.tan(SUN_ANGLE * DEGREE));
        drawEarth({ ...frame, pen, sun, spin: getSiderealAngle(time) });

        const side = cross(radiant, Math.abs(radiant[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
        const length = Math.hypot(...side);
        const unitSide = side.map((value) => value / length) as Vector;
        const pace = (speed * SPEED_UP) / EARTH_RADIUS;
        use(streak, camera, focal);
        gl!.uniform2fv(streak.uCenter, camera.center);
        gl!.uniform3fv(streak.uRadiant, radiant);
        gl!.uniform3fv(streak.uSide, unitSide);
        gl!.uniform3fv(streak.uRise, cross(radiant, unitSide));
        gl!.uniform1f(streak.uMoved, flowed * pace);
        gl!.uniform1f(streak.uLength, 0.22 * pace);
        gl!.bindVertexArray(streakArray);
        gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, STREAK_COUNT);
        gl!.bindVertexArray(null);
      }
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
