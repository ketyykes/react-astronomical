import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { getSiderealAngle } from "@/lib/astronomy/iss-track";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { type GeoPoint, getAxes } from "@/lib/webgl/globe-view";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { type AuroraBand, getViewAxes, type ViewDirection } from "./aurora-scene";
import { AURORA_FRAGMENT, SCENE_FRAGMENT, SCREEN_VERTEX } from "./aurora-shaders";

// 極光很柔和，用較低的解析度畫再放大；每個 CSS 像素畫幾個點
const AURORA_RATIO = 0.6;
// 焦距是畫面範圍高度的幾倍
const FOCAL = 0.8;

export interface AuroraFrame {
  place: GeoPoint;
  // 星空的時刻（毫秒）
  time: number;
  // 飄動用的秒數
  clock: number;
  view: ViewDirection;
  band: AuroraBand;
  // 看的方向在畫布上的位置與畫面範圍的高度（CSS 像素）
  center: { x: number; y: number };
  height: number;
}

export interface AuroraRenderer extends LiveRenderer {
  draw: (frame: AuroraFrame) => void;
}

/** 建立極光的繪製器；無法繪製時為 null */
export async function createAuroraRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<AuroraRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const sky = createDeepSky(gl, await loadSkyAssets());
  const auroraProgram = createProgram(gl, SCREEN_VERTEX, AURORA_FRAGMENT);
  const sceneProgram = createProgram(gl, SCREEN_VERTEX, SCENE_FRAGMENT);
  const programs = [...sky.programs, auroraProgram, sceneProgram];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = sky.setUp();
  const cameraNames = ["uAxes", "uCenter", "uUnit", "uFocal", "uTime"] as const;
  const aurora = getUniforms(gl, auroraProgram, [
    ...cameraNames,
    "uBand",
    "uPole",
    "uStrength",
    "uVisibility",
  ]);
  const scene = getUniforms(gl, sceneProgram, [...cameraNames, "uPole"]);
  const emptyArray = gl.createVertexArray();

  const image = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, image);
  for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const small = { width: 0, height: 0 };

  let maxPixelRatio = 2;
  return {
    draw({ place, time, clock, view, band, center, height: viewHeight }) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        small.width = Math.ceil(clientWidth * AURORA_RATIO);
        small.height = Math.ceil(clientHeight * AURORA_RATIO);
        gl.bindTexture(gl.TEXTURE_2D, image);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGB10_A2,
          small.width,
          small.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_INT_2_10_10_10_REV,
          null,
        );
      }
      const middle: [number, number] = [
        (2 * center.x) / clientWidth - 1,
        1 - (2 * center.y) / clientHeight,
      ];
      const unit: [number, number] = [2 / clientWidth, 2 / clientHeight];
      const focal = viewHeight * FOCAL;
      const axes = getViewAxes(view);

      // 東、北、天頂換成星空的座標：經度加上恆星時就是赤經
      const local = getAxes({
        latitude: place.latitude,
        longitude: place.longitude + getSiderealAngle(time),
      });
      const basis = [local.right, local.up, local.toward];
      drawSky({
        axes: axes.flatMap((vector) =>
          [0, 1, 2].map((axis) =>
            vector.reduce((sum, value, index) => sum + value * basis[index][axis], 0),
          ),
        ),
        center: middle,
        unit,
        focal,
        ratio,
        glow: 0.7,
      });

      gl.bindVertexArray(emptyArray);
      for (const [program, uniforms] of [
        [auroraProgram, aurora],
        [sceneProgram, scene],
      ] as const) {
        gl.useProgram(program);
        gl.uniformMatrix3fv(uniforms.uAxes, false, axes.flat());
        gl.uniform2fv(uniforms.uCenter, middle);
        gl.uniform2fv(uniforms.uUnit, unit);
        gl.uniform1f(uniforms.uFocal, focal);
        gl.uniform1f(uniforms.uTime, clock);
        gl.uniform1f(uniforms.uPole, place.latitude > 0 ? 1 : -1);
      }

      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, small.width, small.height);
      gl.useProgram(auroraProgram);
      gl.uniform2f(aurora.uBand, band.near, band.far);
      gl.uniform1f(aurora.uStrength, band.strength);
      gl.uniform1f(aurora.uVisibility, band.visibility);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 顏色都已經乘上不透明度，和 deep-sky.ts 的混色方式相同
      gl.enable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(sceneProgram);
      gl.bindTexture(gl.TEXTURE_2D, image);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
