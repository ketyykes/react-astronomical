import limbUrl from "@/assets/moon/limb.webp";
import surfaceUrl from "@/assets/moon/surface.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { EclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { getDarkness, type SimulationMoment } from "../simulation-moment";
import { getBeads, MAX_BEADS } from "./beads";
import {
  CORONA_EXTENT,
  CORONA_FRAGMENT,
  LUNAR_FRAGMENT,
  SOLAR_FRAGMENT,
  VERTEX,
} from "./eclipse-shaders";
import { getLimbProfile, LIMB_COLUMNS, LIMB_ROWS } from "./limb";
import { getExtinctionColor, getSkyColor } from "./sky-light";

const RADIANS = Math.PI / 180;
const CORONA_SIZE = 1536;
// 與著色器最後壓縮亮度的倍數相同
const EXPOSURE = 1.25;

export interface EclipseRenderer extends LiveRenderer {
  draw: (moment: SimulationMoment) => void;
}

/** 著色器最後會壓縮亮度，先還原，天空的顏色才會和設計系統相同 */
function beforeExposure(color: number[]): number[] {
  return color.map((value) => -Math.log(1 - value) / EXPOSURE);
}

/** 讀出高度圖的亮度 */
function readPixels(image: ImageBitmap): Uint8Array {
  const canvas = new OffscreenCanvas(LIMB_COLUMNS, LIMB_ROWS);
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, LIMB_COLUMNS, LIMB_ROWS);
  return Uint8Array.from({ length: LIMB_COLUMNS * LIMB_ROWS }, (_, index) => data[index * 4]);
}

/** 建立食相的繪製器；halfView 是畫面較短那一邊的一半，單位是被遮天體的半徑。無法繪製時為 null */
export async function createEclipseRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
  simulation: EclipseSimulation,
  halfView: number,
): Promise<EclipseRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    // 沒有改變時不重畫，畫面要留著
    preserveDrawingBuffer: true,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const isSolar = simulation.type === "solar";
  const program = createProgram(gl, VERTEX, isSolar ? SOLAR_FRAGMENT : LUNAR_FRAGMENT);
  const coronaProgram = isSolar ? createProgram(gl, VERTEX, CORONA_FRAGMENT) : null;
  const programs = coronaProgram ? [program, coronaProgram] : [program];
  const [surface, limb] = await Promise.all([
    loadImage(surfaceUrl),
    isSolar ? loadImage(limbUrl) : null,
    waitForPrograms(gl, programs),
  ]);
  if (programs.some((item) => !gl.getProgramParameter(item, gl.LINK_STATUS))) return null;

  const addTexture = (unit: number, filter: number) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    return texture;
  };

  gl.bindVertexArray(gl.createVertexArray());
  addTexture(0, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, surface);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  surface.close();

  let profile: Float32Array | null = null;
  if (limb && coronaProgram) {
    profile = getLimbProfile(readPixels(limb), simulation.moon);
    limb.close();
    addTexture(1, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, LIMB_COLUMNS, 1, 0, gl.RED, gl.FLOAT, profile);

    const corona = addTexture(2, gl.LINEAR);
    // 較深的色階才不會出現色帶；不支援時用一般的
    const isDeep = gl.getExtension("EXT_color_buffer_float") !== null;
    const format = isDeep ? gl.R16F : gl.R8;
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, CORONA_SIZE, CORONA_SIZE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, corona, 0);
    gl.viewport(0, 0, CORONA_SIZE, CORONA_SIZE);
    gl.useProgram(coronaProgram);
    const { uExtent } = getUniforms(gl, coronaProgram, ["uExtent"]);
    gl.uniform2f(uExtent, CORONA_EXTENT, CORONA_EXTENT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const uniforms = getUniforms(gl, program, [
    "uExtent",
    "uSurface",
    "uFace",
    "uLimb",
    "uCorona",
    "uMoon",
    "uCover",
    "uMoonAngle",
    "uSunAngle",
    "uPixels",
    "uLight",
    "uSky",
    "uMoonColor",
    "uSunColor",
    "uBeads",
    "uBeadCount",
    "uShadow",
    "uUmbra",
    "uPenumbra",
    "uCoverage",
    "uTint",
  ]);
  gl.useProgram(program);
  gl.uniform1i(uniforms.uSurface, 0);
  gl.uniform1i(uniforms.uLimb, 1);
  gl.uniform1i(uniforms.uCorona, 2);
  const { moon, sun, coverRadius, penumbraRadius } = simulation;
  gl.uniform2f(uniforms.uFace, moon.longitude * RADIANS, moon.latitude * RADIANS);

  function setSolar({ x, y, coverage, altitude }: SimulationMoment, moonAngle: number) {
    const closing = getBeads(profile!, { x, y, coverRadius, moonAngle });
    // 快遮住時由月球邊緣的高低算出還有多少光，其他時候用遮住的面積
    const beads = closing && closing.light < 0.06 ? closing : null;
    const light = beads?.light ?? 1 - coverage;
    const darkness = getDarkness(1 - light);

    gl!.uniform2f(uniforms.uMoon, x, y);
    gl!.uniform1f(uniforms.uCover, coverRadius);
    gl!.uniform1f(uniforms.uLight, light);
    gl!.uniform3fv(uniforms.uSky, beforeExposure(getSkyColor(darkness * 0.88)));
    gl!.uniform3fv(uniforms.uMoonColor, beforeExposure(getSkyColor(0.32 + darkness * 0.68)));
    gl!.uniform3fv(uniforms.uSunColor, getExtinctionColor(altitude));
    const total = (beads?.light ?? 0) || 1;
    // 光少到看不見之前，光暈隨亮度慢慢縮小
    const strength = Math.min(1, total / 0.0004) ** 0.4;
    const values = new Float32Array(MAX_BEADS * 3);
    for (const [index, bead] of (beads?.beads ?? []).entries()) {
      values.set([bead.x, bead.y, (bead.light / total) ** 0.7 * strength], index * 3);
    }
    gl!.uniform3fv(uniforms.uBeads, values);
    gl!.uniform1i(uniforms.uBeadCount, beads?.beads.length ?? 0);
  }

  let maxPixelRatio = 2;
  let drawn = "";
  return {
    draw(moment) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      const key = [width, height, moment.time.getTime()].join();
      if (key === drawn) return;
      drawn = key;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      const pixels = Math.min(width, height) / 2 / halfView;
      gl.uniform2f(uniforms.uExtent, width / 2 / pixels, height / 2 / pixels);
      gl.uniform1f(uniforms.uPixels, pixels);

      const moonAngle = (moment.north + moon.tilt) * RADIANS;
      gl.uniform1f(uniforms.uMoonAngle, moonAngle);
      if (sun) {
        gl.uniform1f(uniforms.uSunAngle, (moment.north + sun.tilt) * RADIANS);
        setSolar(moment, moonAngle);
      } else {
        gl.uniform2f(uniforms.uShadow, moment.x, moment.y);
        gl.uniform1f(uniforms.uUmbra, coverRadius);
        gl.uniform1f(uniforms.uPenumbra, penumbraRadius ?? coverRadius);
        gl.uniform1f(uniforms.uCoverage, moment.coverage);
        gl.uniform3fv(uniforms.uSky, getSkyColor(1));
        gl.uniform3fv(uniforms.uTint, getExtinctionColor(moment.altitude));
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
