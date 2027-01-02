import { toUnitVector } from "@/lib/astronomy/sky-geometry";
import { createProgram, getUniforms } from "@/lib/webgl/program";

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPoint;
uniform mat3 uAxes;
uniform vec2 uUnit;
uniform float uFocal;
void main() {
  // 正交矩陣反過來乘就是反矩陣
  vec3 view = aPoint * uAxes;
  // 保留 w，經過背後的線才會正確裁掉
  gl_Position = vec4(view.xy * uFocal * uUnit, 0.0, -view.z);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
uniform float uStrength;
out vec4 color;
void main() { color = vec4(vec3(0.48, 0.64, 0.88) * uStrength, 0.0); }`;

/** 星座連線；lines 是 J2000 赤經與赤緯（度）。先等 program 編譯完再呼叫 setUp */
export function createConstellationLines(gl: WebGL2RenderingContext, lines: number[][][]) {
  const program = createProgram(gl, VERTEX, FRAGMENT);
  return {
    program,
    setUp() {
      const points = lines.flatMap((line) =>
        line.slice(1).flatMap((to, index) =>
          [line[index], to].flatMap(([ra, dec]) => {
            const { x, y, z } = toUnitVector(ra, dec);
            return [x, y, z];
          }),
        ),
      );
      const uniforms = getUniforms(gl, program, ["uAxes", "uUnit", "uFocal", "uStrength"]);
      const array = gl.createVertexArray();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      return (axes: number[], unit: [number, number], focal: number, strength: number) => {
        gl.useProgram(program);
        gl.uniformMatrix3fv(uniforms.uAxes, false, axes);
        gl.uniform2fv(uniforms.uUnit, unit);
        gl.uniform1f(uniforms.uFocal, focal);
        gl.uniform1f(uniforms.uStrength, strength);
        gl.bindVertexArray(array);
        gl.drawArrays(gl.LINES, 0, points.length / 3);
      };
    },
  };
}
