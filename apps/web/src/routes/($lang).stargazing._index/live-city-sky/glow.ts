import { createProgram, getUniforms } from "@/lib/webgl/program";

const VERTEX = `#version 300 es
uniform vec2 uUnit;
out vec2 vPosition;
void main() {
  vec2 position = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(position, 0.0, 1.0);
  vPosition = position / uUnit;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform float uFocal, uAltitude, uLevel, uHaze;
in vec2 vPosition;
out vec4 color;

// 遠方城市的光：在地平線上某個方向，愈往上愈淡
float getDome(float azimuth, float altitude, float at, float width) {
  float across = (azimuth - at) / width;
  return exp(-across * across - altitude * 9.0);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  float up = vPosition.y * cos(uAltitude) + uFocal * sin(uAltitude);
  float forward = uFocal * cos(uAltitude) - vPosition.y * sin(uAltitude);
  float altitude = max(0.0, asin(up / length(vec3(vPosition, uFocal))));
  float azimuth = atan(vPosition.x, forward);
  // 整片天空都亮，愈靠近地平線愈亮也愈黃
  float low = exp(-altitude * 2.6);
  vec3 light = uLevel * mix(vec3(0.2, 0.205, 0.235), vec3(0.62, 0.47, 0.33), low);
  float domes = getDome(azimuth, altitude, -0.62, 0.3) + 0.7 * getDome(azimuth, altitude, 0.5, 0.22);
  light += 0.55 * sqrt(uLevel) * (1.0 - uLevel) * domes * vec3(1.0, 0.76, 0.5);
  // 極小的雜訊，漸層才不會一階一階的
  light += uLevel * (hash(gl_FragCoord.xy) - 0.5) / 128.0;
  // 愈靠近地平線，銀河與星被蓋掉愈多
  color = vec4(light, uHaze * exp(-altitude * 3.2));
}`;

/** 光害照亮的天空，蓋在星空上；先等 program 編譯完再呼叫 setUp */
export function createGlow(gl: WebGL2RenderingContext) {
  const program = createProgram(gl, VERTEX, FRAGMENT);

  return {
    program,
    setUp() {
      const uniforms = getUniforms(gl, program, [
        "uUnit",
        "uFocal",
        "uAltitude",
        "uLevel",
        "uHaze",
      ]);
      const emptyArray = gl.createVertexArray();

      return (
        unit: [number, number],
        focal: number,
        altitude: number,
        level: number,
        haze: number,
      ) => {
        gl.useProgram(program);
        gl.uniform2fv(uniforms.uUnit, unit);
        gl.uniform1f(uniforms.uFocal, focal);
        gl.uniform1f(uniforms.uAltitude, altitude);
        gl.uniform1f(uniforms.uLevel, level);
        gl.uniform1f(uniforms.uHaze, haze);
        gl.bindVertexArray(emptyArray);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    },
  };
}
