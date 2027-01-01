import earthUrl from "@/assets/planets/earth.webp";
import jupiterUrl from "@/assets/planets/jupiter.webp";
import mercuryUrl from "@/assets/planets/mercury.webp";
import neptuneUrl from "@/assets/planets/neptune.webp";
import ringUrl from "@/assets/planets/saturn-ring.webp";
import saturnUrl from "@/assets/planets/saturn.webp";
import sunUrl from "@/assets/planets/sun.webp";
import uranusUrl from "@/assets/planets/uranus.webp";
import venusUrl from "@/assets/planets/venus.webp";
import type { LiveRenderer } from "@/hooks/use-live-canvas";
import type { SolarSystemPlanetId } from "@/lib/astronomy/solar-system";
import { createDeepSky, createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import type { SkyAssets } from "@/lib/live-sky/sky-assets";
import { loadImage } from "@/lib/webgl/load-image";
import { BODY_VERTEX, PLANET_FRAGMENT } from "@/lib/webgl/planet-shaders";
import { createProgram, getUniforms, waitForPrograms } from "@/lib/webgl/program";

import { OUTER_AU, OUTER_RADIUS, type PlanetOrbit } from "../map-scale";
import { dot, FOCAL, getAxes, type Pose, project, type Vector3 } from "./camera";
import { ORBIT_FRAGMENT, ORBIT_VERTEX, SUN_FRAGMENT } from "./orrery-shaders";
import { getPole, PLANET_BODIES } from "./planet-bodies";

type BodyId = SolarSystemPlanetId | "sun";

const SURFACE_URLS: Record<BodyId, string> = {
  sun: sunUrl,
  mercury: mercuryUrl,
  venus: venusUrl,
  earth: earthUrl,
  mars: "/globe/mars-map.webp",
  jupiter: jupiterUrl,
  saturn: saturnUrl,
  uranus: uranusUrl,
  neptune: neptuneUrl,
};
const BODY_IDS = Object.keys(SURFACE_URLS) as BodyId[];

// 軌道與大氣的顏色取自行星本身的樣子，只是示意
const COLORS: Record<SolarSystemPlanetId, { orbit: Vector3; haze: Vector3 }> = {
  mercury: { orbit: [0.62, 0.6, 0.58], haze: [0, 0, 0] },
  venus: { orbit: [0.95, 0.78, 0.48], haze: [0.35, 0.28, 0.16] },
  earth: { orbit: [0.42, 0.68, 1], haze: [0.16, 0.38, 0.85] },
  mars: { orbit: [1, 0.5, 0.3], haze: [0.16, 0.09, 0.06] },
  jupiter: { orbit: [0.92, 0.74, 0.56], haze: [0.1, 0.09, 0.08] },
  saturn: { orbit: [0.95, 0.84, 0.6], haze: [0.1, 0.09, 0.06] },
  uranus: { orbit: [0.58, 0.88, 0.92], haze: [0.1, 0.2, 0.24] },
  neptune: { orbit: [0.46, 0.66, 1], haze: [0.1, 0.18, 0.32] },
};

// 自轉的速度（弧度／秒）是示意
const SPIN_SPEED = 0.1;
const SUN_SPIN_SPEED = 0.02;
const SUN_EXTENT = 11;
const PLANET_EXTENT = 1.1;
const RING_EXTENT = 2.36;

export interface OrreryAssets extends SkyAssets {
  surfaces: Record<BodyId, ImageBitmap>;
  ring: ImageBitmap;
}

export interface OrreryView {
  pose: Pose;
  // 靠近行星的程度，0 是全景、1 是貼近
  closeness: number;
  trueness: number;
  sunRadius: number;
  planets: { id: SolarSystemPlanetId; position: Vector3; radius: number }[];
  // 換年份時才會是新的陣列
  orbits: PlanetOrbit[];
  // 俯瞰圖的中心在畫布上的位置，與一個單位的長度（CSS 像素）
  frame: { x: number; y: number; unit: number };
  // 自轉與太陽表面用的秒數
  clock: number;
}

export interface OrreryRenderer extends LiveRenderer {
  draw: (view: OrreryView) => void;
}

export async function loadSurfaces(): Promise<Pick<OrreryAssets, "surfaces" | "ring">> {
  const [ring, ...images] = await Promise.all([
    loadImage(ringUrl),
    ...BODY_IDS.map((id) => loadImage(SURFACE_URLS[id])),
  ]);
  const surfaces = Object.fromEntries(BODY_IDS.map((id, index) => [id, images[index]]));
  return { ring, surfaces: surfaces as OrreryAssets["surfaces"] };
}

const cross = (a: Vector3, b: Vector3): Vector3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
function normalize(vector: Vector3): Vector3 {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length) as Vector3;
}

/** 天體的三個軸：經度 0 度、東經 90 度與北極，依自轉的角度轉動 */
function getBodyAxes(pole: Vector3, angle: number): [Vector3, Vector3, Vector3] {
  const node = normalize(cross([0, 0, 1], pole[2] > 0.9999 ? [0, 1, 0] : pole));
  const side = cross(pole, node);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const prime = node.map((value, axis) => value * cos + side[axis] * sin) as Vector3;
  return [prime, cross(pole, prime), pole];
}

/** 黃道座標換到赤道座標，黃赤交角 23.44 度 */
function toEquatorial([x, y, z]: Vector3): Vector3 {
  return [x, 0.9174821 * y - 0.3977772 * z, 0.3977772 * y + 0.9174821 * z];
}

/** 建立立體太陽系的繪製器；無法繪製或裝置太慢時為 null */
export async function createOrreryRenderer(
  canvas: HTMLCanvasElement,
  { stars, milkyWay, surfaces, ring }: OrreryAssets,
  isForced: boolean,
): Promise<OrreryRenderer | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !isForced,
  });
  if (!gl) return null;

  const sky = createDeepSky(gl, { stars, milkyWay });
  const orbitProgram = createProgram(gl, ORBIT_VERTEX, ORBIT_FRAGMENT);
  const planetProgram = createProgram(gl, BODY_VERTEX, PLANET_FRAGMENT);
  const sunProgram = createProgram(gl, BODY_VERTEX, SUN_FRAGMENT);
  const programs = [orbitProgram, planetProgram, sunProgram];
  const allPrograms = [...sky.programs, ...programs];
  await waitForPrograms(gl, allPrograms);
  if (allPrograms.some((program) => !gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const camera = programs.map((program) => ({
    program,
    ...getUniforms(gl, program, ["uAxes", "uCenter", "uUnit", "uFocal"]),
  }));
  const orbit = getUniforms(gl, orbitProgram, [
    "uTarget",
    "uDistance",
    "uTrueness",
    "uOuterRadius",
    "uOuterDistance",
    "uWidth",
    "uPlanet",
    "uViewport",
    "uColor",
    "uStrength",
  ]);
  const planet = getUniforms(gl, planetProgram, [
    "uPosition",
    "uRadius",
    "uExtent",
    "uBody",
    "uSun",
    "uHaze",
    "uPixels",
    "uAmbient",
    "uHasRing",
    "uRing",
  ]);
  const sun = getUniforms(gl, sunProgram, [
    "uPosition",
    "uRadius",
    "uExtent",
    "uBody",
    "uPixels",
    "uClock",
    "uGlow",
  ]);

  const drawSky = sky.setUp();
  const ringTexture = createSurfaceTexture(gl, ring, gl.CLAMP_TO_EDGE);
  const surfaceTextures = Object.fromEntries(
    BODY_IDS.map((id) => [id, createSurfaceTexture(gl, surfaces[id], gl.REPEAT)]),
  ) as Record<BodyId, WebGLTexture>;
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, ringTexture);
  gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(planetProgram);
  gl.uniform1i(planet.uRing, 1);

  const emptyArray = gl.createVertexArray();
  const orbitLines = new Map<
    SolarSystemPlanetId,
    { array: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number }
  >();
  let uploadedOrbits: PlanetOrbit[] | null = null;

  function uploadOrbits(orbits: PlanetOrbit[]) {
    if (orbits === uploadedOrbits) return;
    uploadedOrbits = orbits;
    for (const { id, points } of orbits) {
      let line = orbitLines.get(id);
      if (!line) {
        line = { array: gl!.createVertexArray(), buffer: gl!.createBuffer(), count: points.length };
        orbitLines.set(id, line);
        gl!.bindVertexArray(line.array);
        gl!.bindBuffer(gl!.ARRAY_BUFFER, line.buffer);
        // 每一段的起點與終點是陣列裡相鄰的兩個點
        for (const index of [0, 1]) {
          gl!.enableVertexAttribArray(index);
          gl!.vertexAttribPointer(index, 4, gl!.FLOAT, false, 16, index * 16);
          gl!.vertexAttribDivisor(index, 1);
        }
      }
      let previous = -Infinity;
      const data = [...points, points[0]].flatMap(({ x, y, latitude, longitude }) => {
        // 黃經一路遞增，跨過 0 度時不倒退
        let angle = longitude;
        while (angle < previous) angle += 360;
        previous = angle;
        const height = Math.hypot(x, y) * Math.tan((latitude * Math.PI) / 180);
        return [x, y, height, (angle * Math.PI) / 180];
      });
      gl!.bindBuffer(gl!.ARRAY_BUFFER, line.buffer);
      gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(data), gl!.STATIC_DRAW);
    }
  }

  let maxPixelRatio = 2;
  let ratio = 1;
  function resize() {
    ratio = Math.min(window.devicePixelRatio, maxPixelRatio);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    gl!.viewport(0, 0, width, height);
  }

  function drawOrbits({ pose, trueness, planets, orbits, closeness }: OrreryView) {
    uploadOrbits(orbits);
    gl!.useProgram(orbitProgram);
    gl!.uniform3fv(orbit.uTarget, pose.target);
    gl!.uniform1f(orbit.uDistance, pose.distance);
    gl!.uniform1f(orbit.uTrueness, trueness);
    gl!.uniform1f(orbit.uOuterRadius, OUTER_RADIUS);
    gl!.uniform1f(orbit.uOuterDistance, OUTER_AU);
    gl!.uniform1f(orbit.uWidth, 3.2 * ratio);
    gl!.uniform2f(orbit.uViewport, canvas.width, canvas.height);
    gl!.uniform1f(orbit.uStrength, 0.95 - 0.6 * closeness);
    for (const { id, position } of planets) {
      const line = orbitLines.get(id)!;
      gl!.uniform1f(orbit.uPlanet, Math.atan2(position[1], position[0]));
      gl!.uniform3fv(orbit.uColor, COLORS[id].orbit);
      gl!.bindVertexArray(line.array);
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, line.count);
    }
  }

  function drawBodies({ pose, planets, sunRadius, frame, clock, closeness }: OrreryView) {
    const axes = getAxes(pose);
    const toView = (vector: Vector3): Vector3 => [
      dot(vector, axes.right),
      dot(vector, axes.up),
      dot(vector, axes.toward),
    ];
    const bodies = [
      { id: "sun" as const, position: [0, 0, 0] as Vector3, radius: sunRadius },
      ...planets,
    ].map((body) => ({ ...body, projected: project(pose, body.position) }));
    // 由遠到近，近的蓋住遠的
    bodies.sort((a, b) => b.projected.depth - a.projected.depth);

    gl!.bindVertexArray(emptyArray);
    for (const { id, position, radius, projected } of bodies) {
      if (projected.scale === 0) continue;
      const size = radius * projected.scale;
      const pixels = Math.max(0.5, size * frame.unit * ratio);
      gl!.bindTexture(gl!.TEXTURE_2D, surfaceTextures[id]);
      const uniforms = id === "sun" ? sun : planet;
      gl!.useProgram(id === "sun" ? sunProgram : planetProgram);
      gl!.uniform2f(uniforms.uPosition, projected.x, -projected.y);
      gl!.uniform1f(uniforms.uRadius, size);
      gl!.uniform1f(uniforms.uPixels, pixels);
      if (id === "sun") {
        const body = getBodyAxes([0, 0, 1], clock * SUN_SPIN_SPEED).flatMap(toView);
        gl!.uniformMatrix3fv(sun.uBody, false, body);
        gl!.uniform1f(sun.uExtent, SUN_EXTENT);
        gl!.uniform1f(sun.uClock, clock);
        gl!.uniform1f(sun.uGlow, 1 - 0.35 * closeness);
      } else {
        const spin = clock * SPIN_SPEED * (PLANET_BODIES[id].isRetrograde ? -1 : 1);
        gl!.uniformMatrix3fv(planet.uBody, false, getBodyAxes(getPole(id), spin).flatMap(toView));
        gl!.uniform3fv(planet.uSun, toView(normalize(position.map((value) => -value) as Vector3)));
        gl!.uniform3fv(planet.uHaze, COLORS[id].haze);
        // 全景時背光的一面也要看得出是哪一顆
        gl!.uniform1f(planet.uAmbient, 0.34 - 0.315 * closeness);
        gl!.uniform1i(planet.uHasRing, id === "saturn" ? 1 : 0);
        gl!.uniform1f(planet.uExtent, id === "saturn" ? RING_EXTENT : PLANET_EXTENT);
      }
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    }
  }

  return {
    draw(view) {
      resize();
      const { pose, frame } = view;
      const { right, up, toward } = getAxes(pose);
      const { clientWidth, clientHeight } = canvas;
      const center: [number, number] = [
        (2 * frame.x) / clientWidth - 1,
        1 - (2 * frame.y) / clientHeight,
      ];
      const unit: [number, number] = [
        (2 * frame.unit) / clientWidth,
        (2 * frame.unit) / clientHeight,
      ];
      const axes = [right, up, toward];
      drawSky({ axes: axes.flatMap(toEquatorial), center, unit, focal: FOCAL, ratio, glow: 1 });
      for (const { program, uAxes, uCenter, uUnit, uFocal } of camera) {
        gl.useProgram(program);
        gl.uniformMatrix3fv(uAxes, false, axes.flat());
        gl.uniform2fv(uCenter, center);
        gl.uniform2fv(uUnit, unit);
        gl.uniform1f(uFocal, FOCAL);
      }

      drawOrbits(view);
      drawBodies(view);
    },
    setMaxPixelRatio(value) {
      maxPixelRatio = value;
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
