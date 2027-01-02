import { NOISE, SHADE, SHADOW_FRAGMENT } from "@/lib/live-surface/surface-shaders";
import { createProgram, getUniforms } from "@/lib/webgl/program";

import type { Limb } from "./pose";

// 每一段是兩端圓的柱子，畫成這麼多格
const SECTORS = 20;
const RINGS = 8;
/** 每一段的數字：兩端的位置與粗細 8、顏色 3 */
const STRIDE = 11;
const MAX_LIMBS = 60;

// aSpot 是單位球上的方向，aEnd 是靠哪一端；依兩端的粗細拉成柱子
const SHAPE = `
layout(location = 0) in vec3 aSpot;
layout(location = 1) in float aEnd;
layout(location = 2) in vec4 aFrom;
layout(location = 3) in vec4 aTo;

mat3 getTurn() {
  vec3 along = normalize(aTo.xyz - aFrom.xyz + vec3(0.0, 0.0, 1e-5));
  vec3 side = normalize(cross(along, abs(along.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  return mat3(side, cross(along, side), along);
}

vec3 getSpot() {
  vec4 end = mix(aFrom, aTo, aEnd);
  return end.xyz + getTurn() * aSpot * end.w;
}`;

const FIGURE_VERTEX = `#version 300 es
${SHAPE}
layout(location = 4) in vec3 aColor;
uniform mat3 uAxes, uShadowAxes;
uniform vec3 uEye;
uniform vec2 uUnit;
uniform float uFocal, uReach;
out vec3 vSpot, vNormal, vShadow, vColor;
void main() {
  vSpot = getSpot();
  vNormal = getTurn() * aSpot;
  vShadow = vSpot * uShadowAxes / uReach;
  vColor = aColor;
  vec3 seen = (vSpot - uEye) * uAxes;
  gl_Position = vec4(seen.xy * uFocal * uUnit, -seen.z - 0.6, -seen.z);
}`;

const FIGURE_SHADOW_VERTEX = `#version 300 es
${SHAPE}
uniform mat3 uShadowAxes;
uniform float uReach;
void main() {
  vec3 at = getSpot() * uShadowAxes / uReach;
  gl_Position = vec4(at.xy, -at.z, 1.0);
}`;

const FIGURE_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vSpot, vNormal, vShadow, vColor;
uniform vec3 uEye, uSun, uColor, uAmbient;
uniform sampler2DShadow uShadow;
uniform float uRadius, uExposure, uLevel;
out vec4 color;
${NOISE}
${SHADE}

void main() {
  vec3 normal = normalize(vNormal);
  vec3 toward = normalize(uEye - vSpot);
  float facing = dot(normal, uSun);
  float lit = smoothstep(-0.05, 0.9, facing) * 0.95 * mix(1.0, getShade(), smoothstep(0.0, 0.25, facing));
  // 地面反射的光由下往上照，讓背光的一側也看得出形狀
  vec3 bounce = uColor * (0.16 - 0.10 * normal.z) + uAmbient * (0.75 + 0.25 * normal.z);
  float rim = pow(1.0 - max(0.0, dot(normal, toward)), 3.0) * smoothstep(-0.3, 0.6, facing);
  vec3 light = vColor * (uColor * lit * 1.9 + bounce) + uColor * rim * 0.35;
  color = vec4(pow(1.0 - exp(-light * uExposure * 1.5), vec3(1.0 / 2.2)) * uLevel, 1.0);
}`;

export type Color = [number, number, number];
/** 一段身體與它的顏色（線性的 RGB） */
export type ColoredLimb = Pick<Limb, "from" | "to"> & { color: Color };

/** 立體的人。programs 編譯完才能呼叫 setUp */
export function createFigure(gl: WebGL2RenderingContext) {
  const figure = createProgram(gl, FIGURE_VERTEX, FIGURE_FRAGMENT);
  const shadow = createProgram(gl, FIGURE_SHADOW_VERTEX, SHADOW_FRAGMENT);

  function setUp() {
    const vertices: number[] = [];
    const indices: number[] = [];
    // 兩個半球，中間由最後一圈與第一圈相連
    for (let ring = 0; ring <= RINGS * 2 + 1; ring++) {
      const end = ring > RINGS ? 1 : 0;
      const tilt = (((ring - end) / (RINGS * 2)) * 2 - 1) * (Math.PI / 2);
      for (let sector = 0; sector <= SECTORS; sector++) {
        const angle = (sector / SECTORS) * 2 * Math.PI;
        const flat = Math.cos(tilt);
        vertices.push(flat * Math.cos(angle), flat * Math.sin(angle), Math.sin(tilt), end);
        if (ring === 0 || sector === 0) continue;
        const corner = ring * (SECTORS + 1) + sector;
        const below = corner - SECTORS - 1;
        indices.push(below - 1, below, corner, below - 1, corner, corner - 1);
      }
    }
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    for (const [index, size, offset] of [
      [0, 3, 0],
      [1, 1, 12],
    ]) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, 16, offset);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    const limbs = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, limbs);
    gl.bufferData(gl.ARRAY_BUFFER, MAX_LIMBS * STRIDE * 4, gl.DYNAMIC_DRAW);
    for (const [index, size, offset] of [
      [2, 4, 0],
      [3, 4, 16],
      [4, 3, 32],
    ]) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, STRIDE * 4, offset);
      gl.vertexAttribDivisor(index, 1);
    }
    gl.bindVertexArray(null);
    let count = 0;

    return {
      figure: {
        program: figure,
        ...getUniforms(gl, figure, [
          ...(["uAxes", "uShadowAxes", "uEye", "uUnit", "uFocal", "uReach", "uSun"] as const),
          ...(["uColor", "uAmbient", "uShadow", "uRadius", "uExposure", "uLevel"] as const),
        ]),
      },
      shadow: { program: shadow, ...getUniforms(gl, shadow, ["uShadowAxes", "uReach"]) },
      update(items: ColoredLimb[]) {
        count = items.length;
        const data = items.flatMap(({ from, to, color }) => [...from, ...to, ...color]);
        gl.bindBuffer(gl.ARRAY_BUFFER, limbs);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(data));
      },
      draw() {
        gl.bindVertexArray(array);
        gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0, count);
        gl.bindVertexArray(null);
      },
    };
  }

  return { programs: [figure, shadow], setUp };
}
