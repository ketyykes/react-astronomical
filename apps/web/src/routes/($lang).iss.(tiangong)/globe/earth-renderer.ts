import dayUrl from "@/assets/earth/day.webp";
import nightUrl from "@/assets/earth/night.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import {
  type GeoPoint,
  getSiderealAngle,
  getSubsolarPoint,
  type IssTrack,
  ORBIT_MS,
  TRACK_STEP,
} from "@/lib/astronomy/iss-track";
import { createDeepSky, createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { loadSkyAssets } from "@/lib/live-sky/sky-assets";
import { getAxes, getDirection } from "@/lib/webgl/globe-view";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { EARTH_FRAGMENT, EARTH_VERTEX, ORBIT_FRAGMENT, ORBIT_VERTEX } from "./earth-shaders";
import { getOrbitLine, VERTEX_SIZE } from "./orbit-view";

// 背景的星空：焦距是畫布高度的幾倍
const SKY_FOCAL = 0.8;
const LINE_WIDTH = 3.4;

/** 地球在畫布上的中心與半徑（CSS 像素） */
export interface GlobeFrame {
  x: number;
  y: number;
  radius: number;
}

export interface EarthRenderer extends LiveRenderer {
  // center 是正中央的地點，time 是毫秒
  draw: (view: { center: GeoPoint; time: number; track: IssTrack; frame: GlobeFrame }) => void;
}

/** 建立立體地球的繪製器；無法繪製時為 null */
export async function createEarthRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<EarthRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const [day, night, skyAssets] = await Promise.all([
    loadImage(dayUrl),
    loadImage(nightUrl),
    loadSkyAssets(),
  ]);
  const sky = createDeepSky(gl, skyAssets);
  const earthProgram = createProgram(gl, EARTH_VERTEX, EARTH_FRAGMENT);
  const orbitProgram = createProgram(gl, ORBIT_VERTEX, ORBIT_FRAGMENT);
  const programs = [...sky.programs, earthProgram, orbitProgram];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const drawSky = sky.setUp();
  const earth = getUniforms(gl, earthProgram, [
    "uAxes",
    "uCenter",
    "uUnit",
    "uSun",
    "uHalfway",
    "uPixels",
    "uTexels",
    "uNightLevel",
    "uDay",
    "uNight",
  ]);
  const orbit = getUniforms(gl, orbitProgram, [
    "uAxes",
    "uCenter",
    "uUnit",
    "uViewport",
    "uWidth",
    "uNow",
    "uOrbit",
  ]);
  const dayWidth = day.width;
  const nightLevel = Math.log2(night.width / day.width);
  const textures = [day, night].map((image) => createSurfaceTexture(gl, image, gl.REPEAT));
  gl.useProgram(earthProgram);
  gl.uniform1i(earth.uDay, 0);
  gl.uniform1i(earth.uNight, 1);
  gl.uniform1f(earth.uNightLevel, nightLevel);

  const emptyArray = gl.createVertexArray();
  const orbitArray = gl.createVertexArray();
  gl.bindVertexArray(orbitArray);
  const orbitBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, orbitBuffer);
  const stride = VERTEX_SIZE * 4;
  // 每一段的起點與終點是陣列裡相鄰的兩個點
  for (const [index, size, offset] of [
    [0, 4, 0],
    [1, 1, 16],
    [2, 4, stride],
    [3, 1, stride + 16],
  ]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(index, 1);
  }
  let uploadedTrack: IssTrack | null = null;

  let maxPixelRatio = 2;
  return {
    draw({ center, time, track, frame }) {
      const ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const { clientWidth, clientHeight } = canvas;
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      const middle: [number, number] = [
        (2 * frame.x) / clientWidth - 1,
        1 - (2 * frame.y) / clientHeight,
      ];
      const { right, up, toward } = getAxes(center);
      const axes = [right, up, toward];

      // 地球座標加上恆星時的轉動，就是星空的座標
      const angle = (getSiderealAngle(time) * Math.PI) / 180;
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      drawSky({
        axes: axes.flatMap(([x, y, z]) => [x * cos - y * sin, x * sin + y * cos, z]),
        center: middle,
        unit: [2 / clientWidth, 2 / clientHeight],
        focal: clientHeight * SKY_FOCAL,
        ratio,
        // 地球是主角，銀河調暗
        glow: 0.25,
      });

      const unit = [(2 * frame.radius) / clientWidth, (2 * frame.radius) / clientHeight];
      gl.useProgram(earthProgram);
      gl.uniformMatrix3fv(earth.uAxes, false, axes.flat());
      gl.uniform2fv(earth.uCenter, middle);
      gl.uniform2fv(earth.uUnit, unit);
      const sun = getDirection(getSubsolarPoint(time));
      const halfway = sun.map((value, axis) => value + toward[axis]);
      const length = Math.hypot(...halfway) || 1;
      gl.uniform3fv(earth.uSun, sun);
      gl.uniform3fv(
        earth.uHalfway,
        halfway.map((value) => value / length),
      );
      gl.uniform1f(earth.uPixels, frame.radius * ratio);
      gl.uniform1f(earth.uTexels, dayWidth / (2 * Math.PI * frame.radius * ratio));
      for (const [index, texture] of textures.entries()) {
        gl.activeTexture(gl.TEXTURE0 + index);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      }
      gl.bindVertexArray(emptyArray);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindVertexArray(orbitArray);
      if (track !== uploadedTrack) {
        gl.bindBuffer(gl.ARRAY_BUFFER, orbitBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, getOrbitLine(track), gl.STATIC_DRAW);
        uploadedTrack = track;
      }
      gl.useProgram(orbitProgram);
      gl.uniformMatrix3fv(orbit.uAxes, false, axes.flat());
      gl.uniform2fv(orbit.uCenter, middle);
      gl.uniform2fv(orbit.uUnit, unit);
      gl.uniform2f(orbit.uViewport, width, height);
      gl.uniform1f(orbit.uWidth, LINE_WIDTH * ratio);
      gl.uniform1f(orbit.uNow, (time - track.startTime) / TRACK_STEP);
      gl.uniform1f(orbit.uOrbit, ORBIT_MS / TRACK_STEP);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, track.latitudes.length - 1);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
