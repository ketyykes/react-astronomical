import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { FIGURES, getArtOwner } from "./atlas-figures";
import { type AtlasView, getAtlasAxes, getFocal, getForward } from "./atlas-scene";
import { ART_FRAGMENT, ART_VERTEX, LINE_FRAGMENT, LINE_VERTEX } from "./atlas-shaders";

const ART_URLS = import.meta.glob<string>("@/assets/constellations/*.webp", {
  eager: true,
  // 小圖也分開下載，只下載轉到附近的
  query: "?url&no-inline",
  import: "default",
});
// 沒有選到的連線有多亮，以及亮起來與暗下去的快慢（每秒）
const QUIET_LEVEL = 0.3;
const BRIGHTEN_RATE = 1.3;
const DIM_RATE = 2.2;
// 恆星比其他頁面大幾倍
const STAR_SCALE = 1.7;
// 離畫面中央這麼近（餘弦）的圖才下載
const NEAR_ART = Math.cos((75 * Math.PI) / 180);

export interface AtlasRenderer extends LiveRenderer {
  // elapsed 是距離上一格的毫秒數
  draw: (view: AtlasView, current: IauConstellationId, elapsed: number) => void;
}

/** 建立有連線與圖像的星空；無法繪製時為 null */
export async function createAtlasRenderer(
  canvas: HTMLCanvasElement,
  // 一開始就亮著的星座，和靜態圖相同
  first: IauConstellationId,
  isForced: boolean,
): Promise<AtlasRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  // 星星畫大時，銀河的底圖會跟著變粗，所以縮小得少一點
  const sky = createDeepSky(gl, await loadSkyAssets(), 2);
  const lineProgram = createProgram(gl, LINE_VERTEX, LINE_FRAGMENT);
  const artProgram = createProgram(gl, ART_VERTEX, ART_FRAGMENT);
  const programs = [...sky.programs, lineProgram, artProgram];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = sky.setUp();
  const [line, art] = [lineProgram, artProgram].map((program) => ({
    program,
    ...getUniforms(gl, program, ["uAxes", "uUnit", "uFocal", "uLevel", "uSize", "uPlane", "uGlow"]),
  }));
  const lines = createLines(gl);
  const emptyArray = gl.createVertexArray();
  // 每座連線的亮度，以及每張圖亮了多少
  const levels = new Float32Array(FIGURES.length).fill(QUIET_LEVEL);
  const glows = new Float32Array(FIGURES.length);
  const textures = new Map<string, WebGLTexture | null>();
  let maxPixelRatio = 2;

  async function loadArt(id: IauConstellationId) {
    textures.set(id, null);
    const [, url] = Object.entries(ART_URLS).find(([path]) => path.endsWith(`/${id}.webp`))!;
    textures.set(id, createArtTexture(gl!, await loadImage(url)));
  }

  /** 轉到附近才下載圖；還沒下載完時為 null。下載失敗就只有連線 */
  function getTexture(id: IauConstellationId): WebGLTexture | null {
    if (!textures.has(id)) void loadArt(id).catch(() => {});
    return textures.get(id)!;
  }

  await loadArt(first);
  const firstIndex = FIGURES.findIndex(({ id }) => id === first);
  levels[firstIndex] = 1;
  glows[firstIndex] = 1;

  return {
    draw(view, current, elapsed) {
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0) return;
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const width = Math.round(clientWidth * ratio);
      const height = Math.round(clientHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const aspect = clientWidth / clientHeight;
      const focal = getFocal(view.field, aspect);
      const axes = getAtlasAxes(view);
      drawSky({
        axes,
        center: [0, 0],
        unit: [1 / aspect, 1],
        focal,
        // 星星畫大一點，才不會被圖蓋過去
        ratio: ratio * STAR_SCALE,
        glow: 1.1,
      });

      const forward = getForward(view);
      const owner = getArtOwner(current);
      for (const { program, uAxes, uUnit, uFocal, uSize } of [line, art]) {
        gl.useProgram(program);
        gl.uniformMatrix3fv(uAxes, false, axes);
        gl.uniform2f(uUnit, 1 / aspect, 1);
        gl.uniform1f(uFocal, focal);
        gl.uniform2f(uSize, clientWidth, clientHeight);
      }

      gl.bindVertexArray(emptyArray);
      gl.activeTexture(gl.TEXTURE0);
      for (const [index, { id, center, art: plane }] of FIGURES.entries()) {
        levels[index] = approach(levels[index], id === current ? 1 : QUIET_LEVEL, elapsed);
        const isNear =
          center[0] * forward[0] + center[1] * forward[1] + center[2] * forward[2] > NEAR_ART;
        const texture = plane && isNear ? getTexture(id) : null;
        // 圖下載完才開始亮
        glows[index] = approach(glows[index], texture && id === owner ? 1 : 0, elapsed);
        if (!texture) continue;
        gl.uniformMatrix3fv(art.uPlane, false, plane!);
        gl.uniform1f(art.uGlow, glows[index]);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      gl.useProgram(line.program);
      gl.uniform1fv(line.uLevel, levels);
      gl.bindVertexArray(lines.array);
      gl.drawElements(gl.TRIANGLES, lines.count, gl.UNSIGNED_SHORT, 0);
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

function approach(value: number, goal: number, elapsed: number): number {
  const step = ((value < goal ? BRIGHTEN_RATE : DIM_RATE) * elapsed) / 1000;
  return value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);
}

/** 每一段連線是四個頂點、兩個三角形 */
function createLines(gl: WebGL2RenderingContext) {
  const vertices: number[] = [];
  const indices: number[] = [];
  for (const [figure, { segments }] of FIGURES.entries()) {
    for (const [from, to] of segments) {
      const first = vertices.length / 8;
      // 由另一端看過來，左右相反
      vertices.push(...from, ...to, -1, figure, ...from, ...to, 1, figure);
      vertices.push(...to, ...from, 1, figure, ...to, ...from, -1, figure);
      indices.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    }
  }
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  for (const [location, size, offset] of [
    [0, 3, 0],
    [1, 3, 12],
    [2, 2, 24],
  ]) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 32, offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { array, count: indices.length };
}

/** 圖只有明暗，一個色版就夠 */
function createArtTexture(gl: WebGL2RenderingContext, image: ImageBitmap): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}
