import type { DeflectionTable } from "@/lib/physics/wormhole";

import {
  SCREEN_VERTEX,
  SKY_FRAGMENT,
  STAR_FRAGMENT,
  STAR_VERTEX,
  VIEW_FRAGMENT,
} from "./lens-shaders";

// 另一側的星雲沒有細小的結構，解析度可以減半
const NEAR_SKY_SIZE = 512;
const FAR_SKY_SIZE = 256;
// 垂直視角 62 度
const HALF_VIEW = Math.tan((31 * Math.PI) / 180);
const MAX_PIXEL_RATIO = 1.5;
// 慢速裝置改用較低的解析度與較少的星點
const REDUCED_PIXEL_SCALE = 0.5;
const REDUCED_STAR_SCALE = 1 / 8;
const NEAR_STARS = 8000;
const FAR_STARS = 5000;
// 每顆星：方向（3）、亮度、色調
const STAR_VALUES = 5;

// 立方體貼圖各面的水平、垂直與朝外方向，順序與 TEXTURE_CUBE_MAP_POSITIVE_X 起的常數相同
const CUBE_FACES = [
  [0, 0, -1, 0, -1, 0, 1, 0, 0],
  [0, 0, 1, 0, -1, 0, -1, 0, 0],
  [1, 0, 0, 0, 0, 1, 0, 1, 0],
  [1, 0, 0, 0, 0, -1, 0, -1, 0],
  [1, 0, 0, 0, -1, 0, 0, 0, 1],
  [-1, 0, 0, 0, -1, 0, 0, 0, -1],
];

export interface LensRenderer<View> {
  /** 視角與畫布大小都沒有改變時不重繪 */
  draw: (view: View) => void;
  destroy: () => void;
}

/** 某個視角的觀察者與相機 */
export interface LensScene {
  // 相機的右、上、前方向，依欄排列
  camera: number[];
  // 指向中心的單位向量
  center: number[];
  // 觀察者在近側（冷色天空）還是遠側
  isNearSide: boolean;
  // 到中心的距離，改變時才重算光線表
  distance: number;
}

/** 疊在星空與星點之上的圖層 */
export interface LensOverlay<View, Table> {
  // 輸出預乘透明度的顏色
  program: WebGLProgram;
  // 只在 setUp 使用的著色器
  setUpProgram: WebGLProgram;
  // 所有著色器都確認可用後執行一次
  setUp: () => {
    setTable: (table: Table) => void;
    // 設定自己的 uniform；共用的 uniform 已經設好
    prepare: (view: View, isReduced: boolean) => void;
  };
}

export interface LensOptions<View, Table extends DeflectionTable> {
  getScene: (view: View) => LensScene;
  buildTable: (distance: number) => Table;
  tableSize: number;
  // 穿過中央的光線能不能抵達另一側的天空，不能時中央是全黑
  hasFarSky: boolean;
  // 中心是否永遠在 z 軸上，影響減量時留下哪些星點
  isCenterFixed: boolean;
  // 一幀超過這個毫秒數就算慢速裝置（多半沒有顯示卡）；持續播放的畫面要訂得低一些
  slowFrame: number;
  // 貼圖使用 TEXTURE3 起的單元
  createOverlay?: (gl: WebGL2RenderingContext) => LensOverlay<View, Table>;
}

/** 畫面中央每個像素涵蓋的角度（弧度） */
export function getRadiansPerPixel(height: number): number {
  return (2 * HALF_VIEW) / height;
}

/** 均勻分布在天球上的星點，由顯眼到不顯眼排列；同一個種子的星空永遠相同 */
export function createStars(count: number, seed: number, isCenterFixed: boolean): Float32Array {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const stars = Array.from({ length: count }, () => {
    const z = 2 * random() - 1;
    const longitude = 2 * Math.PI * random();
    const radius = Math.sqrt(1 - z * z);
    // 暗星多、亮星少
    const flux = Math.min(1.6, 0.012 * (random() + 1e-4) ** -0.95);
    return [radius * Math.cos(longitude), radius * Math.sin(longitude), z, flux, random()];
  });
  // 越接近正對中心的方向，星光放大越多，會拉成愛因斯坦環；中心會移動時則只看亮度
  const getProminence = ([x, y, , flux]: number[]) =>
    isCenterFixed ? flux / Math.hypot(x, y) : flux;
  return new Float32Array(stars.sort((a, b) => getProminence(b) - getProminence(a)).flat());
}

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

/** 畫出一側的天空，之後每個畫面只要取樣 */
function bakeSky(gl: WebGL2RenderingContext, program: WebGLProgram, isNearSky: boolean) {
  const size = isNearSky ? NEAR_SKY_SIZE : FAR_SKY_SIZE;
  const texture = gl.createTexture();
  const levels = Math.log2(size) + 1;
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
  gl.texStorage2D(gl.TEXTURE_CUBE_MAP, levels, gl.SRGB8_ALPHA8, size, size);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.viewport(0, 0, size, size);
  gl.useProgram(program);
  gl.uniform1f(gl.getUniformLocation(program, "uFaceSize"), size);
  gl.uniform1i(gl.getUniformLocation(program, "uIsNearSky"), Number(isNearSky));
  for (const [index, face] of CUBE_FACES.entries()) {
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_CUBE_MAP_POSITIVE_X + index,
      texture,
      0,
    );
    gl.uniformMatrix3fv(gl.getUniformLocation(program, "uFace"), false, face);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(framebuffer);
  gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
  return texture;
}

/** 沒有光的天空 */
function createDarkSky(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
  // 配置後的內容都是 0
  gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, gl.SRGB8_ALPHA8, 1, 1);
  return texture;
}

function createStarArray(gl: WebGL2RenderingContext, stars: Float32Array) {
  const vertexArray = gl.createVertexArray();
  gl.bindVertexArray(vertexArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
  // 對應 STAR_VERTEX 的 location
  for (const [location, { size, offset }] of [
    { size: 3, offset: 0 },
    { size: 1, offset: 3 },
    { size: 1, offset: 4 },
  ].entries()) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, STAR_VALUES * 4, offset * 4);
    gl.vertexAttribDivisor(location, 1);
  }
  gl.bindVertexArray(null);
  return vertexArray;
}

/** 相機的右、上、前方向，依欄排列；yaw 往右、pitch 往上為正，都為 0 時朝 +z */
export function getCamera(yaw: number, pitch: number): number[] {
  const [sinYaw, cosYaw] = [Math.sin(yaw), Math.cos(yaw)];
  const [sinPitch, cosPitch] = [Math.sin(pitch), Math.cos(pitch)];
  const right = [cosYaw, 0, -sinYaw];
  const up = [-sinYaw * sinPitch, cosPitch, -cosYaw * sinPitch];
  const forward = [sinYaw * cosPitch, sinPitch, cosYaw * cosPitch];
  return [...right, ...up, ...forward];
}

/** 建立繪製器；瀏覽器不支援 WebGL 2 或著色器無法編譯時回傳 null */
export function createLensRenderer<View, Table extends DeflectionTable>(
  canvas: HTMLCanvasElement,
  {
    getScene,
    buildTable,
    tableSize,
    hasFarSky,
    isCenterFixed,
    slowFrame,
    createOverlay,
  }: LensOptions<View, Table>,
): LensRenderer<View> | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) {
    return null;
  }

  // 瀏覽器限制 WebGL 環境的數量，離開頁面時立刻歸還，連同所有資源
  const destroy = () => gl.getExtension("WEBGL_lose_context")?.loseContext();

  const skyProgram = createProgram(gl, SCREEN_VERTEX, SKY_FRAGMENT);
  const viewProgram = createProgram(gl, SCREEN_VERTEX, VIEW_FRAGMENT);
  const starProgram = createProgram(gl, STAR_VERTEX, STAR_FRAGMENT);
  const overlay = createOverlay?.(gl);
  const drawPrograms = [viewProgram, starProgram];
  const setUpPrograms = [skyProgram];
  if (overlay) {
    drawPrograms.push(overlay.program);
    setUpPrograms.push(overlay.setUpProgram);
  }
  for (const program of [...setUpPrograms, ...drawPrograms]) {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      destroy();
      return null;
    }
  }

  const layer = overlay?.setUp();
  const nearSky = bakeSky(gl, skyProgram, true);
  const farSky = hasFarSky ? bakeSky(gl, skyProgram, false) : createDarkSky(gl);
  const starGroups = [
    {
      isNearSky: true,
      count: NEAR_STARS,
      vertexArray: createStarArray(gl, createStars(NEAR_STARS, 1, isCenterFixed)),
    },
  ];
  if (hasFarSky) {
    const vertexArray = createStarArray(gl, createStars(FAR_STARS, 2, isCenterFixed));
    starGroups.push({ isNearSky: false, count: FAR_STARS, vertexArray });
  }
  const emptyArray = gl.createVertexArray();

  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, nearSky);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, farSky);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, tableSize, 1);
  // 浮點紋理不一定能內插，著色器以 texelFetch 自行計算
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const getUniforms = (program: WebGLProgram) => {
    const find = (name: string) => gl.getUniformLocation(program, name);
    return {
      criticalAngle: find("uCriticalAngle"),
      softening: find("uSoftening"),
      center: find("uCenter"),
      isNearSide: find("uIsNearSide"),
      camera: find("uCamera"),
      resolution: find("uResolution"),
      focal: find("uFocal"),
    };
  };
  const passes = drawPrograms.map((program) => ({
    program,
    uniforms: getUniforms(program),
  }));
  const isNearSkyUniform = gl.getUniformLocation(starProgram, "uIsNearSky");
  const imageUniform = gl.getUniformLocation(starProgram, "uImage");
  gl.useProgram(viewProgram);
  gl.uniform1i(gl.getUniformLocation(viewProgram, "uNearSky"), 1);
  gl.uniform1i(gl.getUniformLocation(viewProgram, "uFarSky"), 2);

  let drawnView: View | null = null;
  let drawnDistance: number | null = null;
  gl.viewport(0, 0, canvas.width, canvas.height);
  let table: Table;
  let isReduced = true;
  let isMeasured = false;

  // 讀回一個像素，才會等到真的畫完
  const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

  /** 量一幀完整畫面的耗時，決定要不要減量；只量一次，之後同一個視角的畫面才會完全相同 */
  function measure(view: View) {
    // 第一次繪製包含編譯著色器與產生天空，不列入計時，因此先以減量畫完
    paint(view);
    finish();
    isReduced = false;
    const startedAt = performance.now();
    paint(view);
    finish();
    isReduced = performance.now() - startedAt > slowFrame;
  }

  function draw(view: View) {
    if (!gl || gl.isContextLost()) {
      return;
    }
    if (!isMeasured) {
      isMeasured = true;
      measure(view);
    }
    paint(view);
  }

  function paint(view: View) {
    if (!gl) {
      return;
    }
    const ratio =
      Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO) * (isReduced ? REDUCED_PIXEL_SCALE : 1);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    const isResized = canvas.width !== width || canvas.height !== height;
    if (view === drawnView && !isResized) {
      return;
    }
    if (isResized) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }

    drawnView = view;

    const { camera, center, isNearSide, distance } = getScene(view);
    if (distance !== drawnDistance) {
      drawnDistance = distance;
      table = buildTable(distance);
      gl.activeTexture(gl.TEXTURE0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, tableSize, 1, gl.RED, gl.FLOAT, table.data);
      layer?.setTable(table);
    }

    for (const { program, uniforms } of passes) {
      gl.useProgram(program);
      gl.uniform1f(uniforms.criticalAngle, table.criticalAngle);
      gl.uniform1f(uniforms.softening, table.softening);
      gl.uniform3fv(uniforms.center, center);
      gl.uniform1i(uniforms.isNearSide, Number(isNearSide));
      gl.uniformMatrix3fv(uniforms.camera, false, camera);
      gl.uniform2f(uniforms.resolution, width, height);
      gl.uniform1f(uniforms.focal, 1 / getRadiansPerPixel(height));
    }

    gl.disable(gl.BLEND);
    gl.useProgram(viewProgram);
    gl.bindVertexArray(emptyArray);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 星點以濾色疊加，不會超過最亮
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.useProgram(starProgram);
    for (const { isNearSky, count, vertexArray } of starGroups) {
      gl.bindVertexArray(vertexArray);
      gl.uniform1i(isNearSkyUniform, Number(isNearSky));
      for (const image of [0, 1]) {
        gl.uniform1i(imageUniform, image);
        // 星點由顯眼到不顯眼排列，減量時留下前面的
        gl.drawArraysInstanced(
          gl.TRIANGLE_STRIP,
          0,
          4,
          isReduced ? count * REDUCED_STAR_SCALE : count,
        );
      }
    }

    if (overlay && layer) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(overlay.program);
      layer.prepare(view, isReduced);
      gl.bindVertexArray(emptyArray);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  return { draw, destroy };
}
