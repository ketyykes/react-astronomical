import { createProgram, getUniforms } from "@/lib/webgl/program";

import {
  getScatteringFragment,
  getSkyFragment,
  getTransmittanceFragment,
  SCREEN_VERTEX,
} from "./atmosphere-shaders";

const DEGREE = Math.PI / 180;

/**
 * 依太陽的高度算出整片天空的亮度；要先有 EXT_color_buffer_float，著色器編譯完才能呼叫 setUp。
 * air 是大氣的成分，不指定時是地球
 */
export function createAtmosphere(gl: WebGL2RenderingContext, air?: string) {
  const programs = [
    getTransmittanceFragment(air),
    getScatteringFragment(air),
    getSkyFragment(air),
  ].map((fragment) => createProgram(gl, SCREEN_VERTEX, fragment));

  /** users 是會用到 SKY_LIGHT 的程式 */
  function setUp(users: WebGLProgram[]) {
    const [passProgram, scatteringProgram, skyProgram] = programs;
    const emptyArray = gl.createVertexArray();
    const transmittance = createTable(gl, 512, 64);
    const scattering = createTable(gl, 64, 32);
    const sky = createTable(gl, 128, 256);
    for (const program of [scatteringProgram, skyProgram, ...users]) {
      gl.useProgram(program);
      const samplers = getUniforms(gl, program, ["uTransmittance", "uScattering", "uSky"]);
      gl.uniform1i(samplers.uTransmittance, 0);
      gl.uniform1i(samplers.uScattering, 1);
      gl.uniform1i(samplers.uSky, 2);
    }
    const uniforms = getUniforms(gl, skyProgram, ["uSun", "uGain"]);

    /** 把三張表放到前三個貼圖位置 */
    function bind() {
      for (const [unit, { texture }] of [transmittance, scattering, sky].entries()) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      }
    }
    function fill(table: Table, program: WebGLProgram, unit: number) {
      // 不能一面讀、一面寫同一張表
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.useProgram(program);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(emptyArray);
      gl.bindFramebuffer(gl.FRAMEBUFFER, table.framebuffer);
      gl.viewport(0, 0, table.width, table.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, table.texture);
    }
    // 這兩張表和太陽的位置無關，只算一次
    bind();
    fill(transmittance, passProgram, 0);
    fill(scattering, scatteringProgram, 1);

    let shownAltitude: number | null = null;
    return {
      bind,
      /** 太陽到了新的高度（度）時重算天空，並放好三張表；gain 是曝光 */
      update(altitude: number, gain: number) {
        bind();
        if (altitude === shownAltitude) return;
        shownAltitude = altitude;
        gl.useProgram(skyProgram);
        gl.uniform1f(uniforms.uSun, altitude * DEGREE);
        gl.uniform1f(uniforms.uGain, gain);
        fill(sky, skyProgram, 2);
      },
    };
  }

  return { programs, setUp };
}

interface Table {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
}

/** 存計算結果的貼圖 */
function createTable(gl: WebGL2RenderingContext, width: number, height: number): Table {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, framebuffer, width, height };
}
