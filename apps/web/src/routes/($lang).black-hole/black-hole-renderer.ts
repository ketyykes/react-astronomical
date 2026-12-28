import { buildBlackHoleTable, type BlackHoleTable } from "@/lib/physics/black-hole";
import {
  createLensRenderer,
  createProgram,
  getCamera,
  type LensOverlay,
  type LensScene,
} from "@/lib/webgl/lens-renderer";
import { SCREEN_VERTEX } from "@/lib/webgl/lens-shaders";

import { DISK_FRAGMENT, DISK_TEXTURE_FRAGMENT } from "./disk-shaders";
import type { DiskView } from "./orbit-view";

const TABLE_ROWS = 256;
const TABLE_COLUMNS = 128;
const TEXTURE_WIDTH = 2048;
const TEXTURE_HEIGHT = 512;
// 每秒前進多少光走過史瓦西半徑的時間；內緣約 10 秒轉一圈
const TIME_SCALE = 4.6;
// 每層紋路捲動多久後重來（秒）
const LAYER_PERIOD = 14;

// y 為盤面的法線方向，黑洞在原點
function getScene({ elevation, azimuth, distance }: DiskView): LensScene {
  const camera = getCamera(azimuth, (-elevation * Math.PI) / 180);
  return { camera, center: camera.slice(6), isNearSide: true, distance };
}

/** 兩層紋路的年齡、起始角度與比重；年齡從半個週期起算，因此永遠帶著旋轉造成的螺旋 */
function getLayers(time: number): number[] {
  return [0.5, 0].flatMap((offset) => {
    const cycles = time / LAYER_PERIOD + offset;
    const progress = cycles % 1;
    const age = (progress + 0.5) * LAYER_PERIOD * TIME_SCALE;
    // 每次重來都換一個角度，看不出重複
    return [age, Math.floor(cycles) * 2.4, 1 - Math.abs(2 * progress - 1)];
  });
}

/** 畫出盤面的紋路，之後每個畫面只要取樣 */
function bakeTexture(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  const levels = Math.log2(TEXTURE_WIDTH) + 1;
  gl.texStorage2D(gl.TEXTURE_2D, levels, gl.R8, TEXTURE_WIDTH, TEXTURE_HEIGHT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT);
  gl.useProgram(program);
  gl.uniform2f(gl.getUniformLocation(program, "uSize"), TEXTURE_WIDTH, TEXTURE_HEIGHT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(framebuffer);
  gl.generateMipmap(gl.TEXTURE_2D);
}

function createDisk(gl: WebGL2RenderingContext): LensOverlay<DiskView, BlackHoleTable> {
  const program = createProgram(gl, SCREEN_VERTEX, DISK_FRAGMENT);
  const setUpProgram = createProgram(gl, SCREEN_VERTEX, DISK_TEXTURE_FRAGMENT);

  const setUp = () => {
    const find = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = {
      distance: find("uDistance"),
      hasDoppler: find("uHasDoppler"),
      isReduced: find("uIsReduced"),
      layers: find("uLayers"),
    };
    gl.useProgram(program);
    gl.uniform1i(find("uInverseRadii"), 3);
    gl.uniform1i(find("uTexture"), 4);

    const size = [TABLE_COLUMNS, TABLE_ROWS] as const;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, ...size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE4);
    bakeTexture(gl, setUpProgram);

    return {
      setTable: ({ inverseRadii }: BlackHoleTable) => {
        gl.activeTexture(gl.TEXTURE3);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ...size, gl.RED, gl.FLOAT, inverseRadii);
      },
      prepare: ({ distance, hasDoppler, time }: DiskView, isReduced: boolean) => {
        gl.uniform1f(uniforms.distance, distance);
        gl.uniform1i(uniforms.hasDoppler, Number(hasDoppler));
        gl.uniform1i(uniforms.isReduced, Number(isReduced));
        gl.uniform3fv(uniforms.layers, getLayers(time));
      },
    };
  };

  return { program, setUpProgram, setUp };
}

export function createBlackHoleRenderer(canvas: HTMLCanvasElement) {
  return createLensRenderer(canvas, {
    getScene,
    buildTable: (distance) => buildBlackHoleTable(distance, TABLE_ROWS, TABLE_COLUMNS),
    tableSize: TABLE_ROWS,
    hasFarSky: false,
    isCenterFixed: false,
    // 盤面持續旋轉，至少要每秒約 20 幀
    slowFrame: 45,
    createOverlay: createDisk,
  });
}
