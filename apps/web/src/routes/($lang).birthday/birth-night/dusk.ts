import type { SkyDirection } from "@/lib/astronomy/sky-geometry";
import { getViewAxes, type ViewDirection } from "@/lib/live-sky/view-direction";
import { createProgram, getUniforms } from "@/lib/webgl/program";

const DEGREE = Math.PI / 180;

const VERTEX = `#version 300 es
uniform mat3 uAxes;
uniform vec2 uUnit;
uniform float uFocal;
out vec3 vDirection;
void main() {
  vec2 position = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(position, 0.0, 1.0);
  vDirection = uAxes * vec3(position / uUnit, -uFocal);
}`;

// 黃昏與黎明的天光，直接加在星空上；顏色是示意，頁面有寫
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSun;
uniform float uAltitude;
in vec3 vDirection;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 direction = normalize(vDirection);
  float height = max(0.0, direction.z);
  float day = smoothstep(-15.0, 0.0, uAltitude);
  float glow = smoothstep(-18.0, -2.0, uAltitude);
  // 太陽那一側較亮、較暖；愈靠近天頂，兩側差得愈少
  float toward = 0.5 + 0.5 * dot(direction.xy, uSun);
  float low = exp(-height * 4.5);
  vec3 light = mix(vec3(0.1, 0.2, 0.43), vec3(0.34, 0.4, 0.55), low) * day * day * (0.6 + 0.4 * toward);
  light += vec3(0.62, 0.26, 0.08) * glow * pow(toward, 4.0) * exp(-height * 7.0);
  light += vec3(0.24, 0.07, 0.14) * glow * pow(toward, 2.0) * exp(-abs(height - 0.22) * 7.0) * day;
  // 全黑時地平線附近仍有一點微光
  light += vec3(0.02, 0.03, 0.05) * low;
  color = vec4(light + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 0.0);
}`;

/** 黃昏與黎明的天光。先等 program 編譯完再呼叫 setUp；混色要先設為直接相加 */
export function createDusk(gl: WebGL2RenderingContext) {
  const program = createProgram(gl, VERTEX, FRAGMENT);
  return {
    program,
    setUp() {
      const uniforms = getUniforms(gl, program, ["uAxes", "uUnit", "uFocal", "uSun", "uAltitude"]);
      const emptyArray = gl.createVertexArray();
      return (view: ViewDirection, unit: [number, number], focal: number, sun: SkyDirection) => {
        gl.useProgram(program);
        gl.uniformMatrix3fv(uniforms.uAxes, false, getViewAxes(view).flat());
        gl.uniform2fv(uniforms.uUnit, unit);
        gl.uniform1f(uniforms.uFocal, focal);
        const azimuth = sun.azimuth * DEGREE;
        gl.uniform2f(uniforms.uSun, Math.sin(azimuth), Math.cos(azimuth));
        gl.uniform1f(uniforms.uAltitude, sun.altitude);
        gl.bindVertexArray(emptyArray);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    },
  };
}
