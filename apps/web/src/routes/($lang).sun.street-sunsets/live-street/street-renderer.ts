import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { Street } from "@/lib/astronomy/street-sunsets";
import { createAtmosphere } from "@/lib/live-sky/atmosphere";
import { SCREEN_VERTEX } from "@/lib/live-sky/atmosphere-shaders";
import { getDaySun, getGain, SUN_RADIUS } from "@/lib/live-sky/sun-light";
import { getViewAxes } from "@/lib/live-sky/view-direction";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import {
  BLOCK_FLOATS,
  CELL_COUNT,
  createStreet,
  EYE_HEIGHT,
  type Glow,
  getTraffic,
  MAX_HEIGHT,
  type Street3d,
} from "./street-blocks";
import {
  BACKDROP_FRAGMENT,
  BLOCK_FRAGMENT,
  BLOCK_VERTEX,
  FLARE_FRAGMENT,
  GLOW_FRAGMENT,
  GLOW_VERTEX,
} from "./street-shaders";
import { FIELD, getSeen, getSunTops, PITCH } from "./street-sight";

const DEGREE = Math.PI / 180;
const FLOAT = Float32Array.BYTES_PER_ELEMENT;
const GLOW_FLOATS = 7;
// 太陽在這兩個高度之間，燈逐漸亮起來
const LAMPS_START = 0.5;
const LAMPS_END = -3.5;
const MAX_PIXEL_RATIO = 1.5;

export interface StreetRenderer extends LiveRenderer {
  draw: (view: { street: Street; seed: number; time: number; clock: number }) => void;
}

/** 建立往夕陽看的街道；無法繪製時為 null */
export async function createStreetRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<StreetRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    failIfMajorPerformanceCaveat: !isForced,
  });
  // 天空的亮度相差幾萬倍，要存成浮點數
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const atmosphere = createAtmosphere(gl);
  const programs = [
    createProgram(gl, BLOCK_VERTEX, BLOCK_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, BACKDROP_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, FLARE_FRAGMENT),
    createProgram(gl, GLOW_VERTEX, GLOW_FRAGMENT),
  ];
  const all = [...programs, ...atmosphere.programs];
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const sky = atmosphere.setUp(programs.slice(0, 3));
  const [block, backdrop, flare, glow] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...([
        "uView",
        "uEye",
        "uUnit",
        "uFocal",
        "uAxes",
        "uStreet",
        "uHeights",
        "uSunTops",
        "uLamp",
      ] as const),
      ...(["uTime", "uGain", "uPixel", "uNight", "uSunRay", "uRadius", "uFlatten"] as const),
      ...(["uSeen", "uRatio"] as const),
    ]),
  }));
  const emptyArray = gl.createVertexArray();
  const cube = createCube(gl);
  const buildings = createInstances(gl, cube);
  const cars = createInstances(gl, cube);
  const glows = createGlows(gl);
  const heights = gl.createTexture();
  const sunTops = gl.createTexture();

  let shownSeed: number | null = null;
  let shape: Street3d;
  let maxPixelRatio = MAX_PIXEL_RATIO;

  function setStreet(seed: number) {
    if (seed === shownSeed) return;
    shownSeed = seed;
    shape = createStreet(seed);
    buildings.update(shape.blocks);
    setTops(gl!.TEXTURE3, heights, shape.heights);
  }

  /** 把每一格的高度放進材質，一列是街道的一側 */
  function setTops(unit: number, texture: WebGLTexture, tops: Float32Array) {
    const levels = Uint8Array.from(tops, (top) =>
      Math.min(255, Math.round((top / MAX_HEIGHT) * 255)),
    );
    const rows = tops.length / CELL_COUNT;
    gl!.activeTexture(unit);
    gl!.bindTexture(gl!.TEXTURE_2D, texture);
    gl!.pixelStorei(gl!.UNPACK_ALIGNMENT, 1);
    gl!.texImage2D(
      gl!.TEXTURE_2D,
      0,
      gl!.R8,
      CELL_COUNT,
      rows,
      0,
      gl!.RED,
      gl!.UNSIGNED_BYTE,
      levels,
    );
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.NEAREST);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.NEAREST);
  }

  return {
    draw({ street, seed, time, clock }) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0) return;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      setStreet(seed);
      const sun = getDaySun(time, street);
      const gain = getGain(sun.altitude);
      const heading = street.azimuth * DEGREE;
      const [azimuth, altitude] = [sun.azimuth * DEGREE, sun.altitude * DEGREE];
      const focal = clientHeight / 2 / Math.tan((FIELD / 2) * DEGREE);
      const lamp = (sun.altitude - LAMPS_START) / (LAMPS_END - LAMPS_START);
      const lampLevel = Math.min(1, Math.max(0, lamp));
      const traffic = getTraffic(clock);
      cars.update(new Float32Array(traffic.blocks));
      glows.update([
        ...traffic.glows,
        ...shape.lamps.map((place) => ({
          place,
          color: [lampLevel, 0.78 * lampLevel, 0.48 * lampLevel] as Glow["color"],
          size: 0.9,
        })),
      ]);

      sky.update(sun.altitude, gain);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, heights);
      setTops(gl.TEXTURE4, sunTops, getSunTops(sun, street, shape));
      const seen = getSeen(sun, street, shape);
      const axes = getViewAxes({ azimuth: street.azimuth, altitude: PITCH }).flat();
      for (const uniforms of [block, backdrop, flare, glow]) {
        gl.useProgram(uniforms.program);
        // 沿著街道看，街道座標的右、上、背後
        const [sine, cosine] = [Math.sin(PITCH * DEGREE), Math.cos(PITCH * DEGREE)];
        gl.uniformMatrix3fv(uniforms.uView, false, [1, 0, 0, 0, -sine, cosine, 0, -cosine, -sine]);
        gl.uniformMatrix3fv(uniforms.uAxes, false, axes);
        gl.uniformMatrix3fv(uniforms.uStreet, false, [
          Math.cos(heading),
          -Math.sin(heading),
          0,
          Math.sin(heading),
          Math.cos(heading),
          0,
          0,
          0,
          1,
        ]);
        gl.uniform3f(uniforms.uEye, 0, 0, EYE_HEIGHT);
        gl.uniform2f(uniforms.uUnit, 2 / clientWidth, 2 / clientHeight);
        gl.uniform1f(uniforms.uFocal, focal);
        gl.uniform1f(uniforms.uRatio, ratio);
        gl.uniform1i(uniforms.uHeights, 3);
        gl.uniform1i(uniforms.uSunTops, 4);
        gl.uniform1f(uniforms.uLamp, lampLevel);
        gl.uniform1f(uniforms.uTime, clock);
        gl.uniform1f(uniforms.uGain, gain);
        gl.uniform1f(uniforms.uPixel, 1 / focal / ratio);
        gl.uniform1f(uniforms.uNight, 0);
        gl.uniform3f(
          uniforms.uSunRay,
          Math.cos(altitude) * Math.sin(azimuth),
          Math.cos(altitude) * Math.cos(azimuth),
          Math.sin(altitude),
        );
        gl.uniform1f(uniforms.uRadius, SUN_RADIUS * DEGREE);
        gl.uniform1f(uniforms.uFlatten, sun.flatten);
        gl.uniform1f(uniforms.uSeen, seen);
      }

      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(block.program);
      buildings.draw();
      cars.draw();
      // 天空最後畫，被建築物擋住的地方不必算
      gl.useProgram(backdrop.program);
      gl.bindVertexArray(emptyArray);
      gl.depthRange(1, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthRange(0, 1);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      // 疊上光暈，不會超過全白
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      gl.useProgram(glow.program);
      glows.draw();
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(flare.program);
      gl.bindVertexArray(emptyArray);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthMask(true);
      gl.bindVertexArray(null);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = Math.min(MAX_PIXEL_RATIO, value);
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** 邊長 1 的方塊，每面兩個三角形：位置與法線 */
function createCube(gl: WebGL2RenderingContext): WebGLBuffer {
  const vertices: number[] = [];
  for (const axis of [0, 1, 2]) {
    for (const side of [-0.5, 0.5]) {
      for (const [a, b] of [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ]) {
        const corner = [0, 0, 0];
        corner[axis] = side;
        corner[(axis + 1) % 3] = a;
        corner[(axis + 2) % 3] = b;
        const normal = [0, 0, 0];
        normal[axis] = 2 * side;
        vertices.push(...corner, ...normal);
      }
    }
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  return buffer;
}

/** 一次畫出很多大小與顏色不同的方塊 */
function createInstances(gl: WebGL2RenderingContext, cube: WebGLBuffer) {
  const array = gl.createVertexArray();
  const buffer = gl.createBuffer();
  let count = 0;
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, cube);
  for (const index of [0, 1]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, 3, gl.FLOAT, false, 6 * FLOAT, index * 3 * FLOAT);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [index, size] of [3, 3, 3, 2].entries()) {
    gl.enableVertexAttribArray(index + 2);
    gl.vertexAttribPointer(
      index + 2,
      size,
      gl.FLOAT,
      false,
      BLOCK_FLOATS * FLOAT,
      index * 3 * FLOAT,
    );
    gl.vertexAttribDivisor(index + 2, 1);
  }
  gl.bindVertexArray(null);
  return {
    update(blocks: Float32Array<ArrayBuffer>) {
      count = blocks.length / BLOCK_FLOATS;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, blocks, gl.DYNAMIC_DRAW);
    },
    draw() {
      gl.bindVertexArray(array);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
    },
  };
}

/** 路燈與車燈的光點 */
function createGlows(gl: WebGL2RenderingContext) {
  const array = gl.createVertexArray();
  const buffer = gl.createBuffer();
  let count = 0;
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [index, size] of [3, 3, 1].entries()) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, GLOW_FLOATS * FLOAT, index * 3 * FLOAT);
  }
  gl.bindVertexArray(null);
  return {
    update(glows: Glow[]) {
      count = glows.length;
      const values = glows.flatMap(({ place, color, size }) => [...place, ...color, size]);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.DYNAMIC_DRAW);
    },
    draw() {
      gl.bindVertexArray(array);
      gl.drawArrays(gl.POINTS, 0, count);
    },
  };
}
