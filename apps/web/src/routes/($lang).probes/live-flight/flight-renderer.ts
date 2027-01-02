import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { SolarSystemPlanetId } from "@/lib/astronomy/solar-system";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import type { GeoPoint } from "@/lib/webgl/globe-view";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";
import { createSpacePainter } from "@/lib/webgl/space-painter";

import {
  getCamera,
  getLaunchTime,
  getOrbits,
  getPlanets,
  getProbePosition,
  getTracks,
  HELIOPAUSE,
  type Vector,
  type ViewMode,
} from "./flight-scene";
import { BUBBLE_FRAGMENT, BUBBLE_VERTEX, CRAFT_FRAGMENT, CRAFT_VERTEX } from "./flight-shaders";
import { createVoyager, DISH_RADIUS, MESH_STRIDE } from "./voyager-mesh";

const DEGREE = Math.PI / 180;
// 在 1 AU 看到的太陽半徑（度）
const SUN_ANGLE = 0.2666;
// 鏡頭離太空船幾公尺
const CRAFT_DISTANCE = 19;
// 繞著朝向地球的軸轉多少，長長的懸臂才不會擋住太陽
const CRAFT_ROLL = -38 * DEGREE;

// 顏色取自行星本身的樣子，只是示意
const PLANET_COLORS: Record<SolarSystemPlanetId, Vector> = {
  mercury: [0.62, 0.6, 0.58],
  venus: [0.95, 0.78, 0.48],
  earth: [0.42, 0.68, 1],
  mars: [1, 0.5, 0.3],
  jupiter: [0.92, 0.74, 0.56],
  saturn: [0.95, 0.84, 0.6],
  uranus: [0.58, 0.88, 0.92],
  neptune: [0.46, 0.66, 1],
};
const VOYAGER_COLOR: Vector = [1, 0.74, 0.34];
const PROBE_COLOR: Vector = [0.72, 0.78, 0.9];

export interface FlightView {
  mode: ViewMode;
  time: number;
  turn: GeoPoint;
}

export interface FlightRenderer extends LiveRenderer {
  draw: (view: FlightView) => void;
}

const dot = (a: readonly number[], b: readonly number[]) =>
  a.reduce((sum, value, axis) => sum + value * b[axis], 0);
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (vector: Vector): Vector => {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length) as Vector;
};

/** 建立探測器飛離太陽系的畫面；end 是路線畫到什麼時候，無法繪製時為 null */
export async function createFlightRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
  end: number,
): Promise<FlightRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const deepSky = createDeepSky(gl, await loadSkyAssets());
  const painter = createSpacePainter(gl);
  const programs = [
    createProgram(gl, BUBBLE_VERTEX, BUBBLE_FRAGMENT),
    createProgram(gl, CRAFT_VERTEX, CRAFT_FRAGMENT),
  ];
  const all = [...deepSky.programs, ...painter.programs, ...programs];
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = deepSky.setUp();
  const startFrame = painter.setUp();
  const [bubble, craft] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...(["uUnit", "uSpot", "uRadius", "uBright", "uCenter", "uFocal", "uDistance"] as const),
      ...(["uView", "uSpin", "uSun", "uLocalSun", "uFill", "uDishRadius"] as const),
    ]),
  }));

  const { vertices, indices } = createVoyager();
  const craftArray = gl.createVertexArray();
  gl.bindVertexArray(craftArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (const [index, size, offset] of [
    [0, 3, 0],
    [1, 3, 3],
    [2, 3, 6],
    [3, 1, 9],
  ]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, MESH_STRIDE * 4, offset * 4);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  const orbits = getOrbits();
  const tracks = getTracks(end);
  let maxPixelRatio = 2;
  let drawn = "";

  return {
    draw({ mode, time, turn }) {
      const { clientWidth, clientHeight } = canvas;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const next = [mode, time, turn.latitude, turn.longitude, ratio, clientWidth, clientHeight];
      // 停著的時候畫面不會變，不必重畫
      if (next.join() === drawn || clientWidth === 0) return;
      drawn = next.join();
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const camera = getCamera(mode, time, turn, clientWidth / clientHeight);
      const focal = clientHeight / 2 / Math.tan((camera.field / 2) * DEGREE);
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const isFar = mode === "far";
      const glow = isFar ? 0.3 : 0.8;
      drawSky({ axes: camera.axes, center: camera.center, unit, focal, ratio, glow });
      const pen = startFrame({ camera, width: clientWidth, height: clientHeight, ratio });

      const sunSpot = pen.getSpot([0, 0, 0]);
      const distance = Math.hypot(...camera.position);
      if (isFar && sunSpot) {
        const radius =
          (focal * HELIOPAUSE) / Math.sqrt(Math.max(1, distance ** 2 - HELIOPAUSE ** 2));
        // 鏡頭還在裡面或太近時看不到整個泡泡
        const bright = Math.min(1, Math.max(0, (distance / HELIOPAUSE - 1.6) / 1.2));
        if (bright > 0) {
          gl.useProgram(bubble.program);
          gl.uniform2fv(bubble.uUnit, unit);
          gl.uniform2fv(bubble.uSpot, sunSpot);
          gl.uniform1f(bubble.uRadius, radius);
          gl.uniform1f(bubble.uBright, bright);
          pen.fill(sunSpot, radius);
        }
      }

      for (const { id, points } of orbits) {
        pen.drawLine(points, PLANET_COLORS[id], () => (isFar ? 0.42 : 0.3), 1.5);
      }
      if (sunSpot) {
        const size = focal * Math.tan((SUN_ANGLE * DEGREE) / Math.max(0.3, distance));
        // 離得愈遠，太陽愈暗；從遠處看整個太陽系時固定大小
        pen.drawSun(sunSpot, isFar ? 2.5 : Math.max(1, size), isFar ? 0.9 : getGlow(distance));
      }
      for (const { id, at } of getPlanets(time)) {
        const spot = pen.getSpot(at);
        if (spot) pen.drawDot(spot, 2, PLANET_COLORS[id]);
      }

      if (isFar) drawTracks();
      else drawCraft();

      function drawTracks() {
        for (const { id, points } of tracks) {
          if (time < getLaunchTime(id)) continue;
          const passed = points.filter((point) => point.time <= time).map(({ at }) => at);
          const now = getProbePosition(id, time);
          const isVoyager = id === "voyager-1";
          const color = isVoyager ? VOYAGER_COLOR : PROBE_COLOR;
          const line = [...passed, now];
          pen.drawLine(
            line,
            color,
            (index) => 0.25 + 0.7 * (index / line.length) ** 2,
            isVoyager ? 2.8 : 2,
          );
          const spot = pen.getSpot(now);
          if (spot) pen.drawDot(spot, isVoyager ? 4.5 : 3.5, color);
        }
      }

      function drawCraft() {
        const sun = normalize(camera.position.map((value) => -value) as Vector);
        // 天線朝著地球，從這麼遠看和太陽幾乎是同一個方向；其他方向是示意
        const side = normalize(cross([0.25, 0.1, 1], sun));
        const rise = cross(sun, side);
        const [cos, sin] = [Math.cos(CRAFT_ROLL), Math.sin(CRAFT_ROLL)];
        const x = side.map((value, axis) => value * cos + rise[axis] * sin) as Vector;
        const y = cross(sun, x);
        gl!.useProgram(craft.program);
        gl!.uniform2fv(craft.uUnit, unit);
        gl!.uniform2fv(craft.uCenter, camera.center);
        gl!.uniform1f(craft.uFocal, focal);
        gl!.uniform1f(craft.uDistance, CRAFT_DISTANCE);
        gl!.uniformMatrix3fv(craft.uView, false, camera.axes);
        gl!.uniformMatrix3fv(craft.uSpin, false, [...x, ...y, ...sun]);
        gl!.uniform3fv(craft.uSun, sun);
        gl!.uniform3f(craft.uLocalSun, dot(sun, x), dot(sun, y), dot(sun, sun));
        // 從畫面左上方、鏡頭這一側照過來
        const fill = [0, 1, 2].map(
          (axis) =>
            -0.55 * camera.axes[axis] + 0.5 * camera.axes[axis + 3] + 0.67 * camera.axes[axis + 6],
        );
        gl!.uniform3fv(craft.uFill, fill);
        gl!.uniform1f(craft.uDishRadius, DISH_RADIUS);
        gl!.enable(gl!.DEPTH_TEST);
        gl!.disable(gl!.BLEND);
        gl!.bindVertexArray(craftArray);
        gl!.drawElements(gl!.TRIANGLES, indices.length, gl!.UNSIGNED_INT, 0);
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

/** 光芒的大小；離得再遠，太陽仍然比滿月亮得多 */
const getGlow = (distance: number) => 2.4 / (1 + 0.3 * Math.log10(Math.max(1, distance)));
