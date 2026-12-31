export function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return program;
}

/** 等著色器在背景編譯完；瀏覽器不支援時直接繼續，由之後的查詢等它 */
export async function waitForPrograms(gl: WebGL2RenderingContext, programs: WebGLProgram[]) {
  const extension = gl.getExtension("KHR_parallel_shader_compile");
  if (!extension) return;
  const isDone = () =>
    programs.every((program) => gl.getProgramParameter(program, extension.COMPLETION_STATUS_KHR));
  while (!isDone()) await new Promise((resolve) => setTimeout(resolve, 16));
}

export function getUniforms<Name extends string>(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  names: Name[],
) {
  return Object.fromEntries(
    names.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<Name, WebGLUniformLocation | null>;
}
