import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { getLorentzFactor } from "@/lib/physics/time-dilation";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import linesUrl from "./constellation-lines.bin?url";
import {
  FIELD,
  getForwardShift,
  getShipAxes,
  getWindowAxes,
  type WindowView,
} from "./window-scene";
import {
  LINE_FRAGMENT,
  LINE_VERTEX,
  SKY_FRAGMENT,
  SKY_VERTEX,
  STAR_FRAGMENT,
  STAR_VERTEX,
} from "./window-shaders";

const DEGREE = Math.PI / 180;
// 每段連線切成幾小段，光行差把直線彎曲時才平順
const LINE_STEPS = 8;

export interface WindowRenderer extends LiveRenderer {
  draw: (heading: [number, number], beta: number, view: WindowView) => void;
}

/** 建立從船上看到的星空；無法繪製時為 null */
export async function createWindowRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<WindowRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const [{ stars, milkyWay }, lines] = await Promise.all([loadSkyAssets(), loadLines()]);
  const programs = [
    createProgram(gl, SKY_VERTEX, SKY_FRAGMENT),
    createProgram(gl, LINE_VERTEX, LINE_FRAGMENT),
    createProgram(gl, STAR_VERTEX, STAR_FRAGMENT),
  ];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const [skyProgram, lineProgram, starProgram] = programs;
  const cameras = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      "uAxes",
      "uUnit",
      "uFocal",
      "uForward",
      "uBeta",
      "uSqueeze",
      "uGamma",
    ]),
  }));
  const { uColor } = getUniforms(gl, lineProgram, ["uColor"]);
  const { uScale } = getUniforms(gl, starProgram, ["uScale"]);
  createSurfaceTexture(gl, milkyWay, gl.REPEAT);
  const emptyArray = gl.createVertexArray();
  const lineArray = createPoints(gl, lines, 2);
  const starArray = createPoints(gl, stars, 4);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let shown = "";
  let maxPixelRatio = 2;
  return {
    draw(heading, beta, view) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      // 等速飛行時星空不會動，沒有改變時不必重畫
      const next = [heading, beta, view.yaw, view.pitch, ratio, clientWidth, clientHeight].join();
      if (next === shown || clientWidth === 0) return;
      shown = next;

      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      const focal = clientHeight / 2 / Math.tan((FIELD / 2) * DEGREE);
      for (const camera of cameras) {
        gl.useProgram(camera.program);
        gl.uniformMatrix3fv(camera.uAxes, false, getWindowAxes(heading, view));
        gl.uniform2f(camera.uUnit, 2 / clientWidth, 2 / clientHeight);
        gl.uniform1f(camera.uFocal, focal);
        gl.uniform3fv(camera.uForward, getShipAxes(heading)[2]);
        gl.uniform1f(camera.uBeta, beta);
        gl.uniform1f(camera.uSqueeze, 1 / getForwardShift(beta));
        gl.uniform1f(camera.uGamma, getLorentzFactor(beta));
      }

      gl.disable(gl.BLEND);
      gl.useProgram(skyProgram);
      gl.bindVertexArray(emptyArray);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.useProgram(lineProgram);
      gl.uniform4f(uColor, 0.48, 0.64, 0.88, 0.34);
      gl.bindVertexArray(lineArray);
      gl.drawArrays(gl.LINES, 0, lines.length / 2);

      gl.useProgram(starProgram);
      gl.uniform1f(uScale, ratio);
      gl.bindVertexArray(starArray);
      gl.drawArrays(gl.POINTS, 0, stars.length / 4);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

function createPoints(gl: WebGL2RenderingContext, points: Float32Array, size: number) {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
  return array;
}

/** 星座連線切成小段，每一點是赤經與赤緯（弧度） */
async function loadLines(): Promise<Float32Array> {
  const response = await fetch(linesUrl);
  if (!response.ok) throw new Error(`星座連線回傳 ${response.status}`);
  const data = new DataView(await response.arrayBuffer());
  const read = (index: number) => {
    const a = (data.getUint16(index * 4, true) / 65535) * 360 * DEGREE;
    const d = (data.getInt16(index * 4 + 2, true) / 32767) * 90 * DEGREE;
    return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  };
  const points: number[] = [];
  for (let index = 0; index < data.byteLength / 4; index += 2) {
    const [from, to] = [read(index), read(index + 1)];
    for (let step = 0; step < LINE_STEPS * 2; step++) {
      // 每小段的頭與尾
      const ratio = Math.ceil(step / 2) / LINE_STEPS;
      const [x, y, z] = from.map((value, axis) => value + (to[axis] - value) * ratio);
      points.push(Math.atan2(y, x), Math.atan2(z, Math.hypot(x, y)));
    }
  }
  return new Float32Array(points);
}
