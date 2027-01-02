import earthUrl from "@/assets/earth/day.webp";
import moonUrl from "@/assets/moon/surface.webp";
import jupiterUrl from "@/assets/planets/jupiter.webp";
import sunUrl from "@/assets/planets/sun.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import { createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import {
  FRAME_WIDTH,
  getPlacements,
  ORIGIN_X,
  type Placement,
  type ScaleObjectId,
} from "@/lib/physics/cosmic-scale";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { CENTER_Y, getAxisY } from "../components/scale-scene";
import darkCloudUrl from "./photos/dark-cloud.webp";
import herculesAUrl from "./photos/hercules-a.webp";
import magellanicUrl from "./photos/large-magellanic-cloud.webp";
import milkyWayUrl from "./photos/milky-way.webp";
import orionUrl from "./photos/orion-nebula.webp";
import taiwanUrl from "./photos/taiwan.webp";
import tarantulaUrl from "./photos/tarantula-nebula.webp";
import { CLOUD_IDS, type CloudId, createCloud, POINT_SIZE } from "./point-clouds";
import {
  BODIES,
  CLOUDS,
  getBackdrop,
  getOrbits,
  getTurn,
  ORBIT_COLORS,
  type Photo,
  type Sphere,
} from "./scale-bodies";
import {
  BACKDROP_FRAGMENT,
  EDGE_FRAGMENT,
  HOLE_FRAGMENT,
  ORBITS_FRAGMENT,
  PHOTO_FRAGMENT,
  POINTS_FRAGMENT,
  POINTS_VERTEX,
  SCREEN_VERTEX,
  SPHERE_FRAGMENT,
} from "./scale-shaders";

const IMAGES = {
  earth: earthUrl,
  moon: moonUrl,
  jupiter: jupiterUrl,
  sun: sunUrl,
  taiwan: taiwanUrl,
  "dark-cloud": darkCloudUrl,
  "orion-nebula": orionUrl,
  "tarantula-nebula": tarantulaUrl,
  "large-magellanic-cloud": magellanicUrl,
  "milky-way": milkyWayUrl,
  "hercules-a": herculesAUrl,
};
type ImageName = keyof typeof IMAGES;

// 球體的光暈最多畫到半徑的幾倍
const HALO_REACH = 2.2;
// 光點組成的天體小於這麼寬時，光點擠在一起，改畫得淡一點
const FULL_CLOUD_SIZE = 380;

/** 比例圖在畫布上的範圍（CSS 像素） */
export interface ChartBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ScaleRenderer extends LiveRenderer {
  draw: (zoom: number, box: ChartBox, clock: number) => void;
}

/** 在比例圖後面畫出有真實感的天體；無法繪製時為 null */
export async function createScaleRenderer(
  canvas: HTMLCanvasElement,
  isForced: boolean,
): Promise<ScaleRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const names = Object.keys(IMAGES) as ImageName[];
  const images = await Promise.all(names.map((name) => loadImage(IMAGES[name])));
  const programs = [
    createProgram(gl, SCREEN_VERTEX, BACKDROP_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, SPHERE_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, PHOTO_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, ORBITS_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, HOLE_FRAGMENT),
    createProgram(gl, SCREEN_VERTEX, EDGE_FRAGMENT),
    createProgram(gl, POINTS_VERTEX, POINTS_FRAGMENT),
  ];
  await waitForPrograms(gl, programs);
  if (programs.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const [backdrop, sphere, photo, orbits, hole, edge, points] = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, [
      ...(["uHeight", "uRatio", "uBox", "uCenter", "uRadius", "uTime"] as const),
      ...(["uGround", "uZoom", "uDusk", "uStars", "uGalaxies", "uOrigin", "uSpace"] as const),
      ...(["uSpan", "uTurn", "uTilt", "uGlow", "uBoil", "uAir"] as const),
      ...(["uHalf", "uFade", "uBlack", "uBright", "uSolid", "uCut"] as const),
      ...(["uOrbits", "uColors", "uScreen", "uSize"] as const),
    ]),
  }));
  const textures = Object.fromEntries(
    names.map((name, index) => [
      name,
      createSurfaceTexture(
        gl,
        images[index],
        name === "earth" || name === "jupiter" || name === "sun" ? gl.REPEAT : gl.CLAMP_TO_EDGE,
      ),
    ]),
  ) as Record<ImageName, WebGLTexture>;
  const clouds = new Map<CloudId, ReturnType<typeof createCloudArray>>();
  for (const id of CLOUD_IDS) clouds.set(id, createCloudArray(gl, await createCloud(id)));
  const emptyArray = gl.createVertexArray();
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let maxPixelRatio = 2;
  let ratio = 1;
  let chart: ChartBox = { left: 0, top: 0, width: 0, height: 0 };

  type Program = typeof backdrop;
  /** 只畫中心周圍、在比例圖範圍內的長方形；範圍外看不到天體，左側除外 */
  function fill(
    { program }: Program,
    center: [number, number],
    half: [number, number],
    area = { top: chart.top, right: chart.left + chart.width, bottom: chart.top + chart.height },
  ) {
    const toPixel = (value: number, limit: number) =>
      Math.round(Math.min(limit, Math.max(0, value)) * ratio);
    const left = toPixel(center[0] - half[0], area.right);
    const right = toPixel(center[0] + half[0], area.right);
    const top = toPixel(Math.max(center[1] - half[1], area.top), area.bottom);
    const bottom = toPixel(center[1] + half[1], area.bottom);
    if (right <= left || bottom <= top) return;
    gl!.useProgram(program);
    gl!.bindVertexArray(emptyArray);
    gl!.scissor(left, canvas.height - bottom, right - left, bottom - top);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  function drawSphere(body: Sphere, center: [number, number], radius: number, clock: number) {
    gl!.useProgram(sphere.program);
    gl!.uniform2fv(sphere.uCenter, center);
    gl!.uniform1f(sphere.uRadius, radius);
    gl!.uniform1f(sphere.uTime, clock);
    gl!.uniform1f(sphere.uSpan, body.texture ? (body.span ?? 360) : 0);
    gl!.uniform1f(sphere.uTurn, getTurn(body, clock));
    gl!.uniform1f(sphere.uTilt, body.tilt ?? 0);
    gl!.uniform3fv(sphere.uGlow, body.glow ?? [0, 0, 0]);
    gl!.uniform3fv(sphere.uBoil, body.boil ?? [0, 0, 0]);
    gl!.uniform3fv(sphere.uAir, body.air ?? [0, 0, 0]);
    gl!.uniform1f(sphere.uBright, body.bright ?? 2);
    gl!.bindTexture(gl!.TEXTURE_2D, textures[body.texture ?? "moon"]);
    fill(sphere, center, [radius * HALO_REACH, radius * HALO_REACH]);
  }

  function drawPhoto(id: ImageName, body: Photo, center: [number, number], size: number) {
    const [x, y] = body.offset ?? [0, 0];
    const middle: [number, number] = [center[0] - x * size, center[1] - y * size];
    const half: [number, number] = [(body.width * size) / 2, (body.height * size) / 2];
    gl!.useProgram(photo.program);
    gl!.uniform2fv(photo.uCenter, middle);
    gl!.uniform2fv(photo.uHalf, half);
    // 放大到只看得到邊緣時，天體以外的背景會變得模糊，因此收起來
    const inner = 1 / body.width;
    const spill = body.isSolid ? Math.min(1, Math.max(0, size / chart.width - 0.8)) : 0;
    const [from, to] = body.fade;
    gl!.uniform2f(
      photo.uFade,
      from + (Math.min(from, inner * 0.8) - from) * spill,
      to + (Math.min(to, inner) - to) * spill,
    );
    gl!.uniform1f(photo.uBlack, body.black ?? 0);
    gl!.uniform1f(photo.uBright, body.bright ?? 1);
    gl!.uniform1f(photo.uSolid, body.isSolid ? 1 : 0);
    gl!.uniform1f(photo.uCut, spill);
    gl!.bindTexture(gl!.TEXTURE_2D, textures[id]);
    fill(photo, middle, half);
  }

  function drawCloud(id: CloudId, center: [number, number], radius: number, clock: number) {
    const { array, count } = clouds.get(id)!;
    const { bright, size, speed = 0, tilt = 0 } = CLOUDS[id];
    const share = (radius * 2) / FULL_CLOUD_SIZE;
    // 太小看不見
    if (share < 0.04) return;
    gl!.useProgram(points.program);
    gl!.uniform2fv(points.uCenter, center);
    gl!.uniform2f(points.uScreen, canvas.width / ratio, canvas.height / ratio);
    gl!.uniform1f(points.uRadius, radius);
    gl!.uniform1f(points.uTurn, clock * speed);
    gl!.uniform1f(points.uTilt, tilt);
    gl!.uniform1f(points.uBright, Math.min(1, share ** 1.3) * bright);
    gl!.uniform1f(points.uSize, Math.min(1.5, Math.max(0.7, share)) * size);
    gl!.bindVertexArray(array);
    gl!.scissor(0, 0, canvas.width, canvas.height);
    gl!.drawArrays(gl!.POINTS, 0, count);
  }

  /** 星雲與星系的邊緣很淡，放大到只看得到邊緣時加上淡淡的輪廓，才知道旁邊還有更大的天體 */
  function drawEdge(center: [number, number], half: [number, number]) {
    const strength = Math.min(1, Math.max(0, (half[0] * 2) / chart.width - 1.2));
    if (strength === 0) return;
    gl!.useProgram(edge.program);
    gl!.uniform2fv(edge.uCenter, center);
    gl!.uniform2fv(edge.uHalf, half);
    gl!.uniform1f(edge.uBright, strength);
    fill(edge, center, half);
  }

  function drawBody(id: ScaleObjectId, center: [number, number], size: number, clock: number) {
    const body = BODIES[id];
    if (!body) return;
    const radius = size / 2;
    if (body.kind === "sphere") {
      drawSphere(body, center, radius, clock);
    } else if (body.kind === "photo") {
      drawPhoto(id as ImageName, body, center, size);
    } else if (body.kind !== "points") {
      const target = body.kind === "hole" ? hole : orbits;
      gl!.useProgram(target.program);
      gl!.uniform2fv(target.uCenter, center);
      gl!.uniform1f(target.uRadius, radius);
      gl!.uniform1f(target.uTime, clock);
      if (body.kind === "orbits") {
        gl!.uniform2fv(target.uOrbits, getOrbits(clock));
        gl!.uniform3fv(target.uColors, ORBIT_COLORS);
      }
      const reach = radius * (body.kind === "hole" ? 2 : 1.05);
      fill(target, center, [reach, reach]);
    }
    if (clouds.has(id as CloudId)) drawCloud(id as CloudId, center, radius, clock);
  }

  return {
    draw(zoom, box, clock) {
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0 || box.width === 0) return;
      chart = box;
      ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
      const width = Math.max(1, Math.round(clientWidth * ratio));
      const height = Math.max(1, Math.round(clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      const unit = box.width / FRAME_WIDTH;
      // 比例圖的座標換成畫布上的位置
      const toCanvas = (x: number, y: number): [number, number] => [
        box.left + x * unit,
        box.top + box.height / 2 + (y - CENTER_Y) * unit,
      ];
      for (const { program, uHeight, uRatio, uBox } of [
        backdrop,
        sphere,
        photo,
        orbits,
        hole,
        edge,
        points,
      ]) {
        gl.useProgram(program);
        gl.uniform1f(uHeight, clientHeight);
        gl.uniform1f(uRatio, ratio);
        gl.uniform4f(uBox, box.left, box.top, box.left + box.width, box.top + box.height);
      }

      const axisY = getAxisY(zoom);
      const { dusk, stars, galaxies } = getBackdrop(zoom);
      gl.disable(gl.BLEND);
      gl.enable(gl.SCISSOR_TEST);
      gl.useProgram(backdrop.program);
      gl.uniform1f(backdrop.uGround, toCanvas(0, axisY)[1]);
      gl.uniform2fv(backdrop.uOrigin, toCanvas(ORIGIN_X, axisY));
      gl.uniform1f(backdrop.uZoom, zoom);
      gl.uniform1f(backdrop.uDusk, dusk);
      gl.uniform1f(backdrop.uStars, stars);
      gl.uniform1f(backdrop.uGalaxies, galaxies);
      gl.uniform3f(backdrop.uSpace, ...SPACE);
      const middle: [number, number] = [clientWidth / 2, clientHeight / 2];
      fill(backdrop, middle, middle, { top: 0, right: clientWidth, bottom: clientHeight });

      gl.enable(gl.BLEND);
      // 由大到小，較小的才不會被旁邊的光蓋住
      for (const placement of getPlacements(zoom).reverse()) {
        const { id, x, size, width: across, height: tall, isGrounded } = placement;
        const center = toCanvas(x + across / 2, isGrounded ? axisY - size / 2 : axisY);
        drawBody(id, center, size * unit, clock);
        if (isFaint(placement)) drawEdge(center, [(across * unit) / 2, (tall * unit) / 2]);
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

/** 沒有明顯邊緣的天體：照片裡的星雲與星系，以及只有光點的 */
function isFaint({ id }: Placement): boolean {
  const body = BODIES[id];
  return body?.kind === "points" || (body?.kind === "photo" && id !== "taiwan");
}

// 和深色區塊的底色相同：oklch(0.17 0.035 262)
const SPACE: [number, number, number] = [0.027, 0.055, 0.11];

function createCloudArray(gl: WebGL2RenderingContext, values: Float32Array) {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  const stride = POINT_SIZE * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 12);
  return { array, count: values.length / POINT_SIZE };
}
