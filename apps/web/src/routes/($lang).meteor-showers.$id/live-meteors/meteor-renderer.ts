import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createDeepSky } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { FOCAL, HOUR_SECONDS, type MeteorHour, unpackMeteors } from "./meteor-hour";
import { METEOR_FRAGMENT, METEOR_VERTEX } from "./meteor-shaders";

export interface MeteorRenderer extends LiveRenderer {
  draw: (hour: MeteorHour, clock: number) => void;
}

/** 建立星空與流星的繪製器；無法繪製時為 null */
export async function createMeteorRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<MeteorRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const sky = createDeepSky(gl, await loadSkyAssets());
  const meteorProgram = createProgram(gl, METEOR_VERTEX, METEOR_FRAGMENT);
  const programs = [...sky.programs, meteorProgram];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = sky.setUp();
  const { uUnit, uTime } = getUniforms(gl, meteorProgram, ["uUnit", "uTime"]);
  const meteorArray = gl.createVertexArray();
  gl.bindVertexArray(meteorArray);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // 每顆流星 7 個數字：起點、終點，以及開始、歷時、亮度
  for (const [location, size, offset] of [
    [0, 4, 0],
    [1, 3, 16],
  ]) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, offset);
    gl.vertexAttribDivisor(location, 1);
  }

  let shown: MeteorHour | null = null;
  let startClock = 0;
  let count = 0;
  let maxPixelRatio = 2;
  return {
    draw(hour, clock) {
      if (shown !== hour) {
        // 換了城市，從頭播放
        shown = hour;
        startClock = clock;
        const meteors = unpackMeteors(hour.meteors);
        count = meteors.length;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array(
            meteors.flatMap(({ from, to, start, duration, brightness }) => [
              ...from,
              ...to,
              start,
              duration,
              brightness,
            ]),
          ),
          gl.STATIC_DRAW,
        );
      }

      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const pixels = Math.min(clientWidth, clientHeight) / 100;
      drawSky({
        axes: hour.axes,
        center: [0, 0],
        unit: [2 / clientWidth, 2 / clientHeight],
        focal: FOCAL * pixels,
        ratio,
        glow: 0.6,
      });

      gl.useProgram(meteorProgram);
      gl.uniform2f(uUnit, (2 * pixels) / clientWidth, (2 * pixels) / clientHeight);
      gl.uniform1f(uTime, (clock - startClock) % HOUR_SECONDS);
      gl.bindVertexArray(meteorArray);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
