import coastUrl from "@/assets/launches/ground-coast.webp";
import farUrl from "@/assets/launches/ground-far.webp";
import padUrl from "@/assets/launches/ground-pad.webp";
import valleyUrl from "@/assets/launches/ground-valley.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createAtmosphere } from "@/lib/live-sky/atmosphere";
import { SCREEN_VERTEX } from "@/lib/live-sky/atmosphere-shaders";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { getRide } from "./ride-flight";
import { createPart, PART_STRIDE, type PartId } from "./ride-parts";
import { EARTH, getParts, getShot, getSunDirection, HEADING } from "./ride-scene";
import {
  BACKDROP_FRAGMENT,
  FLAME_FRAGMENT,
  PART_FRAGMENT,
  PART_VERTEX,
  SMOKE_FRAGMENT,
  SMOKE_VERTEX,
} from "./ride-shaders";
import { getSmoke, PUFF_STRIDE } from "./ride-smoke";

const DEGREE = Math.PI / 180;
/** 垂直方向的視角（度） */
const FIELD = 38;
/** 引擎的底部離地面幾公尺 */
const PAD_HEIGHT = 4.7;
// 第一節的重心，分離後繞著它翻轉
const BOOSTER_CENTER = 20;
// 第二節噴嘴的高度
const SECOND_NOZZLE = 42.6;
const FLOAT = Float32Array.BYTES_PER_ELEMENT;

type Vector = [number, number, number];
const add = (a: Vector, b: Vector, scale = 1): Vector => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
  a[2] + b[2] * scale,
];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a: Vector): Vector => {
  const size = Math.hypot(...a);
  return [a[0] / size, a[1] / size, a[2] / size];
};

/** 火箭的三個軸；angle 是機頭抬起幾度，spin 是繞著軸轉幾度 */
function getTurn(angle: number, spin = 0): [Vector, Vector, Vector] {
  const [cosine, sine] = [Math.cos(angle * DEGREE), Math.sin(angle * DEGREE)];
  const side: Vector = [sine, 0, -cosine];
  const left: Vector = [0, 1, 0];
  const [c, s] = [Math.cos(spin * DEGREE), Math.sin(spin * DEGREE)];
  return [
    add([side[0] * c, side[1] * c, side[2] * c], left, s),
    add([left[0] * c, left[1] * c, left[2] * c], side, -s),
    [cosine, 0, sine],
  ];
}

export interface RideRenderer extends LiveRenderer {
  // time 是起飛後幾秒，burned 是火焰跳動了幾秒
  draw: (view: { time: number; burned: number }) => void;
}

/** 建立跟著火箭飛的畫面；無法繪製時為 null */
export async function createRideRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<RideRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    failIfMajorPerformanceCaveat: !isForced,
  });
  // 空氣的亮度相差很多倍，要存成浮點數
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const images = Promise.all([padUrl, valleyUrl, coastUrl, farUrl].map(loadImage));
  const atmosphere = createAtmosphere(gl);
  const programs = [
    createProgram(gl, SCREEN_VERTEX, BACKDROP_FRAGMENT),
    createProgram(gl, PART_VERTEX, PART_FRAGMENT),
    createProgram(gl, SMOKE_VERTEX, SMOKE_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, FLAME_FRAGMENT),
  ];
  const all = [...programs, ...atmosphere.programs];
  await waitForPrograms(gl, all);
  if (all.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;
  const maps = (await images).map((image) => createMap(gl, image));

  const sky = atmosphere.setUp(programs.slice(0, 3));
  const [backdrop, part, smoke, flame] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...(["uAxes", "uEye", "uSun", "uUnit", "uFocal", "uPixel", "uArc", "uHeading"] as const),
      ...([
        "uPad",
        "uValley",
        "uCoast",
        "uFar",
        "uCamera",
        "uTurn",
        "uMove",
        "uHeight",
        "uFire",
      ] as const),
      ...(["uSeconds", "uRocket", "uNozzle", "uBack", "uFlame", "uThick"] as const),
    ]),
  }));
  const emptyArray = gl.createVertexArray();
  const parts = new Map<PartId, ReturnType<typeof createMesh>>();
  for (const id of ["booster", "second", "fairing", "satellite", "pad"] as const) {
    parts.set(id, createMesh(gl, createPart(id)));
  }
  const puffs = createPuffs(gl);
  const sun = getSunDirection();
  let maxPixelRatio = 2;

  return {
    draw({ time, burned }) {
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0) return;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ride = getRide(time);
      const state = getParts(time);
      const shot = getShot(time);
      const body = getTurn(ride.angle);
      const along = body[2];
      const [side, lift] = [shot.side * DEGREE, shot.lift * DEGREE];
      const toward: Vector = [
        Math.cos(lift) * Math.cos(side),
        Math.cos(lift) * Math.sin(side),
        Math.sin(lift),
      ];
      // 起飛時火箭還沒離開，鏡頭也不能鑽到地面下
      const camera = add(
        [along[0] * shot.target, 0, along[2] * shot.target],
        toward,
        shot.distance,
      );
      const ground = ride.altitude * 1000 + PAD_HEIGHT;
      camera[2] = Math.max(camera[2], 3 - ground);
      const center: Vector = [along[0] * shot.target, 0, along[2] * shot.target];
      const back = normalize(add(camera, center, -1));
      const right = normalize(cross([0, 0, 1], back));
      const axes = [...right, ...cross(back, right), ...back];
      const focal = clientHeight / 2 / Math.tan((FIELD / 2) * DEGREE);
      const arc = ride.downrange / EARTH;
      // 太陽的方向不變，但腳下的地面轉過去了
      const shownSun: Vector = [
        sun[0] * Math.cos(arc) - sun[2] * Math.sin(arc),
        sun[1],
        sun[2] * Math.cos(arc) + sun[0] * Math.sin(arc),
      ];

      sky.bind();
      for (const [index, map] of maps.entries()) {
        gl.activeTexture(gl.TEXTURE3 + index);
        gl.bindTexture(gl.TEXTURE_2D, map);
      }
      for (const uniforms of [backdrop, part, smoke, flame]) {
        gl.useProgram(uniforms.program);
        gl.uniformMatrix3fv(uniforms.uAxes, false, axes);
        gl.uniform3fv(uniforms.uSun, shownSun);
        gl.uniform2f(uniforms.uUnit, 2 / clientWidth, 2 / clientHeight);
        gl.uniform1f(uniforms.uFocal, focal);
        gl.uniform1f(uniforms.uPixel, 1 / focal / ratio);
        gl.uniform3fv(uniforms.uCamera, camera);
        gl.uniform1f(uniforms.uSeconds, burned);
      }

      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(backdrop.program);
      gl.uniform3f(backdrop.uEye, camera[0] / 1000, camera[1] / 1000, (camera[2] + ground) / 1000);
      gl.uniform2f(backdrop.uArc, Math.sin(arc), Math.cos(arc));
      gl.uniform2f(backdrop.uHeading, Math.sin(HEADING * DEGREE), Math.cos(HEADING * DEGREE));
      gl.uniform1f(backdrop.uRocket, ride.altitude);
      gl.uniform1i(backdrop.uPad, 3);
      gl.uniform1i(backdrop.uValley, 4);
      gl.uniform1i(backdrop.uCoast, 5);
      gl.uniform1i(backdrop.uFar, 6);
      gl.bindVertexArray(emptyArray);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(part.program);
      gl.uniform1f(part.uHeight, ride.altitude);
      const drawPart = (id: PartId, turn: [Vector, Vector, Vector], move: Vector, fire = 0) => {
        gl.uniformMatrix3fv(part.uTurn, false, turn.flat());
        gl.uniform3fv(part.uMove, move);
        gl.uniform1f(part.uFire, fire);
        parts.get(id)!.draw();
      };
      if (ground < 3000) drawPart("pad", getTurn(90), [0, 0, PAD_HEIGHT - ground], state.first);
      const { booster, fairing } = state;
      if (!booster || booster.behind < 4000) {
        const turned = getTurn(ride.angle + (booster?.turn ?? 0));
        const middle = add([0, 0, 0], along, BOOSTER_CENTER - (booster?.behind ?? 0));
        drawPart("booster", turned, add(middle, turned[2], -BOOSTER_CENTER), state.first);
      }
      drawPart("second", body, [0, 0, 0], state.second);
      if (!fairing || fairing.behind < 4000) {
        for (const half of [0, 1]) {
          // 兩片各往外側移動，並繞著底部往外翻
          const spin = half * 180 - 50;
          const base = getTurn(ride.angle, spin);
          const tip = (fairing?.turn ?? 0) * DEGREE;
          const out = base[1];
          const turned: [Vector, Vector, Vector] = [
            base[0],
            add(
              [out[0] * Math.cos(tip), out[1] * Math.cos(tip), out[2] * Math.cos(tip)],
              along,
              -Math.sin(tip),
            ),
            add(
              [along[0] * Math.cos(tip), along[1] * Math.cos(tip), along[2] * Math.cos(tip)],
              out,
              Math.sin(tip),
            ),
          ];
          const pivot = add(
            add([0, 0, 0], along, 62 - (fairing?.behind ?? 0)),
            out,
            fairing?.aside ?? 0,
          );
          drawPart("fairing", turned, add(pivot, turned[2], -62));
        }
      }
      if (fairing) drawPart("satellite", body, add([0, 0, 0], along, state.satellite));

      gl.depthMask(false);
      gl.enable(gl.BLEND);
      const smokes = getSmoke(time, camera, back);
      if (smokes.length > 0) {
        gl.useProgram(smoke.program);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        puffs.draw(smokes);
      }
      gl.disable(gl.DEPTH_TEST);
      if (state.first > 0 || state.second > 0) {
        const isFirst = state.first > 0;
        // 空氣越稀薄，火焰散得越開
        const thin = 1 - Math.exp(-Math.max(0, ride.altitude - 3) / 22);
        gl.useProgram(flame.program);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
        gl.uniform3fv(flame.uNozzle, add([0, 0, 0], along, isFirst ? 0.3 : SECOND_NOZZLE));
        gl.uniform3f(flame.uBack, -along[0], -along[1], -along[2]);
        gl.uniform1f(flame.uThick, isFirst ? 1 - 0.45 * thin : 0);
        // 噴嘴的半徑、散開的斜率、長度、亮度
        const shape = isFirst
          ? [1.9, 0.04 + 0.5 * thin, 34 + 60 * thin, state.first * (7 - 3 * thin)]
          : [1.5, 0.9, 30, state.second * 0.9];
        gl.uniform4fv(flame.uFlame, shape);
        gl.bindVertexArray(emptyArray);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.depthMask(true);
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

function createMap(gl: WebGL2RenderingContext, image: ImageBitmap): WebGLTexture {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  image.close();
  return texture;
}

function createMesh(gl: WebGL2RenderingContext, values: Float32Array<ArrayBuffer>) {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  for (const [index, size] of [3, 3, 1].entries()) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, PART_STRIDE * FLOAT, index * 3 * FLOAT);
  }
  gl.bindVertexArray(null);
  return {
    draw() {
      gl.bindVertexArray(array);
      gl.drawArrays(gl.TRIANGLES, 0, values.length / PART_STRIDE);
    },
  };
}

function createPuffs(gl: WebGL2RenderingContext) {
  const array = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [index, size] of [4, 3].entries()) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, PUFF_STRIDE * FLOAT, index * 4 * FLOAT);
    gl.vertexAttribDivisor(index, 1);
  }
  gl.bindVertexArray(null);
  return {
    draw(values: number[]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.DYNAMIC_DRAW);
      gl.bindVertexArray(array);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, values.length / PUFF_STRIDE);
    },
  };
}
