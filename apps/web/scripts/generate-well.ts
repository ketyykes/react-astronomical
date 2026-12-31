// 產生首頁的石砌井壁與井緣（src/assets/well/*.webp）：以著色器畫出從井底往上看的樣子，不是照片。
// 需要 ImageMagick 的 convert（含 WebP 支援）。用法：node scripts/generate-well.ts
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const OUTPUT = fileURLToPath(new URL("../src/assets/well/", import.meta.url));

/** 半徑以井口（星圖的地平線）為 1；extent 是影像邊緣的半徑，要與 routes/($lang)._index/components/well.css 相同 */
const IMAGES = [
  { name: "wall", part: 0, size: 2000, extent: 4, quality: 0.45 },
  { name: "wall-small", part: 0, size: 1100, extent: 4, quality: 0.45 },
  { name: "rim", part: 1, size: 1000, extent: 1.25, quality: null },
];

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform float uSize, uExtent;
uniform int uPart, uLight;
out vec4 color;

const float PI = 3.14159265;
const float RIM = 1.115;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, scale = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += scale * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    scale *= 0.5;
  }
  return sum;
}

// 一圈 count 塊的石牆：回傳明暗、每塊的編號與石面的紋理
vec3 masonry(float turn, float height, float count) {
  float row = floor(height);
  float x = turn * count + 0.5 * mod(row, 2.0) + hash(vec2(row, 3.0)) * 0.35;
  float id = hash(vec2(mod(floor(x), count), row));
  vec2 f = vec2(fract(x), fract(height));
  float wobble = (noise(vec2(x * 7.0, height * 5.0)) - 0.5) * 0.05;
  float joint = smoothstep(0.0, 0.05, min(f.x, 1.0 - f.x) + wobble * 0.6)
              * smoothstep(0.0, 0.11, min(f.y, 1.0 - f.y) + wobble);
  // 光從上面來：每塊石頭的上緣較亮、下緣較暗
  float bevel = smoothstep(0.72, 1.0, f.y) * 0.5 - smoothstep(0.3, 0.0, f.y) * 0.45;
  float grain = fbm(vec2(x * 9.0, height * 6.0)) * 0.6 + fbm(vec2(x * 31.0, height * 21.0)) * 0.4;
  float shade = (0.62 + 0.38 * id) * (0.55 + 0.9 * grain) * (1.0 + bevel);
  return vec3(shade * mix(0.16, 1.0, joint), id, grain);
}

void main() {
  vec2 position = (gl_FragCoord.xy / uSize * 2.0 - 1.0) * uExtent;
  float radius = length(position);
  float turn = fract(atan(position.x, position.y) / (2.0 * PI) + 1.0 / 72.0);

  if (uPart == 0) {
    // 眼睛在井底，離眼睛愈遠（愈高）的一圈看起來愈小
    float height = RIM / max(radius, 0.4);
    vec3 stone = masonry(turn, height * 15.0, 30.0);
    // 愈往下愈暗，青苔也愈多
    float moss = smoothstep(0.5, 0.72, stone.z + (0.62 - height) * 0.5);
    if (uLight == 1) {
      float strength = smoothstep(0.2, 1.0, height);
      float shade = clamp(stone.x, 0.0, 1.0);
      vec3 lit = mix(vec3(0.655, 0.71, 0.77), vec3(0.975, 0.982, 0.99), smoothstep(0.02, 0.95, shade));
      lit = mix(lit, lit * vec3(0.95, 0.985, 0.95), moss * 0.6);
      color = vec4(mix(vec3(0.955, 0.968, 0.98), lit, 0.18 + 0.82 * strength), 1.0);
    } else {
      vec3 base = mix(vec3(0.098, 0.128, 0.175), vec3(0.050, 0.135, 0.095), moss);
      vec3 lit = base * stone.x * pow(min(height, 1.0), 2.3) * 1.15;
      color = vec4(pow(lit, vec3(1.0 / 2.2)), 1.0);
    }
    return;
  }

  // 井緣：36 塊石頭，每塊 10 度；第一塊的中央朝北
  float across = (radius - 1.0) / (RIM - 1.0);
  float x = turn * 36.0;
  float id = hash(vec2(floor(x), 9.0));
  float grain = fbm(vec2(x * 5.0, across * 4.0)) * 0.6 + fbm(vec2(x * 19.0, across * 15.0)) * 0.4;
  float joint = smoothstep(0.0, 0.035, min(fract(x), 1.0 - fract(x)) + (noise(vec2(across * 9.0, floor(x))) - 0.5) * 0.02);
  float inner = smoothstep(0.17, 0.0, across), outer = smoothstep(0.84, 1.0, across);
  float shade = (0.7 + 0.3 * id) * (0.6 + 0.8 * grain) * mix(0.2, 1.0, joint) * (1.0 + inner * 0.9 - outer * 0.75);
  float pixel = uExtent * 2.0 / uSize;
  float alpha = smoothstep(1.0 - pixel, 1.0 + pixel, radius) * smoothstep(RIM + pixel, RIM - pixel, radius);
  vec3 rim = uLight == 1
    ? mix(vec3(0.47, 0.53, 0.61), vec3(0.985, 0.99, 0.995), smoothstep(0.05, 1.05, shade))
    : pow(vec3(0.155, 0.19, 0.245) * shade, vec3(1.0 / 2.2));
  // 井緣突出來，下面的石牆有影子
  float shadow = smoothstep(RIM + 0.12, RIM, radius) * step(1.05, radius) * (uLight == 1 ? 0.35 : 0.75);
  float total = alpha + shadow * (1.0 - alpha);
  vec3 dark = uLight == 1 ? vec3(0.32, 0.38, 0.45) : vec3(0.0);
  color = vec4(total > 0.0 ? (rim * alpha + dark * shadow * (1.0 - alpha)) / total : vec3(0.0), total);
}`;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage();
mkdirSync(OUTPUT, { recursive: true });

for (const { name, part, size, extent, quality } of IMAGES) {
  for (const theme of ["dark", "light"]) {
    const data = await page.evaluate(
      ({ vertex, fragment, part, size, extent, quality, isLight }) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const gl = canvas.getContext("webgl2", {
          premultipliedAlpha: false,
          preserveDrawingBuffer: true,
        })!;
        const program = gl.createProgram();
        for (const [type, source] of [
          [gl.VERTEX_SHADER, vertex],
          [gl.FRAGMENT_SHADER, fragment],
        ] as const) {
          const shader = gl.createShader(type)!;
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            throw new Error(gl.getShaderInfoLog(shader)!);
          }
          gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        gl.useProgram(program);
        gl.uniform1f(gl.getUniformLocation(program, "uSize"), size);
        gl.uniform1f(gl.getUniformLocation(program, "uExtent"), extent);
        gl.uniform1i(gl.getUniformLocation(program, "uPart"), part);
        gl.uniform1i(gl.getUniformLocation(program, "uLight"), isLight ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return quality === null
          ? canvas.toDataURL("image/png")
          : canvas.toDataURL("image/webp", quality);
      },
      {
        vertex: VERTEX,
        fragment: FRAGMENT,
        part,
        size,
        extent,
        quality,
        isLight: theme === "light",
      },
    );
    const file = Buffer.from(data.split(",")[1], "base64");
    const output = `${OUTPUT}${name}-${theme}.webp`;
    if (quality === null) {
      // 瀏覽器輸出的 WebP 不壓縮透明度，改由 convert 輸出，檔案小一半以上
      execFileSync("convert", ["png:-", "-define", "webp:alpha-quality=40", output], {
        input: file,
      });
    } else {
      writeFileSync(output, file);
    }
    console.log(`${name}-${theme}.webp`, Math.round(statSync(output).size / 1024), "KB");
  }
}
await browser.close();
