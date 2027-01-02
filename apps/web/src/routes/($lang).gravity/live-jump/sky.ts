import earthUrl from "@/assets/planets/earth.webp";
import ringUrl from "@/assets/planets/saturn-ring.webp";
import { createSurfaceTexture } from "@/lib/live-sky/deep-sky";
import { NOISE, STAR_VERTEX } from "@/lib/live-surface/surface-shaders";
import { getDirection } from "@/lib/live-surface/view";
import { loadImage } from "@/lib/webgl/load-image";
import { createProgram, getUniforms } from "@/lib/webgl/program";

import type { Scene } from "./jump-scene";

const DEGREE = Math.PI / 180;
const EARTH_UNIT = 3;
const RING_UNIT = 4;
// 土星環畫成在北緯幾度往南看到的樣子
const RING_LATITUDE = 38;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vSpot;
uniform mat3 uAxes;
uniform float uFocal, uLevel, uDensity, uHasSky;
uniform vec3 uZenith, uHorizon, uGlow, uSun;
// 天體的方向與半徑（弧度）；0 沒有、1 地球、2 冥衛一
uniform vec3 uBody;
uniform float uBodyRadius;
uniform int uBodyKind;
uniform bool uHasRings;
uniform vec2 uRingTurn;
uniform sampler2D uEarth, uRing;
out vec4 color;
${NOISE}

// 環的內緣與外緣，土星的赤道半徑是 1
const vec2 RING = vec2(1.154, 2.340);

/** 從地面看到的環：視線與赤道面的交點離土星中心多遠 */
vec4 getRing(vec3 ray) {
  // 往南看時，右方是西；土星的北極是 z
  vec3 up = vec3(uRingTurn.x, 0.0, uRingTurn.y);
  vec3 south = vec3(uRingTurn.y, 0.0, -uRingTurn.x);
  vec3 seen = ray.x * vec3(0.0, -1.0, 0.0) + ray.y * south + ray.z * up;
  if (seen.z > -1e-4) return vec4(0.0);
  vec3 spot = up - seen * (up.z / seen.z);
  float at = (length(spot.xy) - RING.x) / (RING.y - RING.x);
  // 在判斷範圍之前取樣，邊緣的縮小程度才正確
  vec4 ring = texture(uRing, vec2(at, 0.5));
  return at > 0.0 && at < 1.0 ? ring : vec4(0.0);
}

void main() {
  vec3 ray = normalize(uAxes * vec3(vSpot, -uFocal));
  vec3 light = vec3(0.0);
  float cover = 0.0;

  if (uBodyKind > 0) {
    vec3 side = normalize(cross(uBody, vec3(0.0, 0.0, 1.0)));
    vec3 rise = cross(side, uBody);
    vec2 spot = vec2(dot(ray, side), dot(ray, rise)) / sin(uBodyRadius);
    float away = length(spot);
    float pixel = 1.5 / (uFocal * sin(uBodyRadius));
    if (away < 1.0 + pixel && dot(ray, uBody) > 0.0) {
      float height = sqrt(max(0.0, 1.0 - away * away));
      vec3 normal = side * spot.x + rise * spot.y - uBody * height;
      float facing = dot(normal, uSun);
      float lit = smoothstep(-0.06, 0.35, facing) * (0.35 + 0.65 * max(0.0, facing));
      vec3 surface;
      if (uBodyKind == 1) {
        vec2 place = vec2(atan(spot.x, height) / 6.28318 + 0.80, acos(clamp(spot.y, -1.0, 1.0)) / 3.14159);
        surface = pow(textureLod(uEarth, place, 2.0).rgb, vec3(0.85)) * 1.35;
        // 邊緣的大氣偏藍
        surface += vec3(0.16, 0.34, 0.62) * pow(1.0 - height, 2.0);
      } else {
        vec3 at = vec3(spot, height);
        float blotch = noise(at * 2.3 + 4.0) * 0.6 + noise(at * 6.0) * 0.3 + noise(at * 15.0) * 0.1;
        surface = vec3(0.66, 0.64, 0.62) * (0.72 + 0.5 * blotch);
        // 北極有一片暗紅色
        surface = mix(surface, vec3(0.42, 0.27, 0.22), smoothstep(0.55, 0.9, spot.y + 0.25 * (blotch - 0.5)) * 0.8);
      }
      cover = 1.0 - smoothstep(1.0 - pixel, 1.0, away);
      light = surface * (lit + 0.06) * cover;
    }
  }

  if (uHasSky > 0.0) {
    float altitude = asin(clamp(ray.z, -1.0, 1.0));
    float low = exp(-max(0.0, altitude) * 4.5);
    vec3 air = mix(uZenith, uHorizon, low);
    float along = max(0.0, dot(ray, uSun));
    air += uGlow * (0.45 * pow(along, 10.0) + 0.6 * pow(along, 90.0) + 3.5 * pow(along, 3000.0));
    if (uHasRings) {
      vec4 ring = getRing(ray);
      // 離地平線愈近，被霧氣遮住愈多
      air = mix(air, air * 0.35 + ring.rgb * 0.92, ring.a * 0.9 * smoothstep(0.0, 0.16, altitude));
    }
    // 很淡的大氣只在地平線上有一層層的霧
    float layers = 0.75 + 0.25 * sin(altitude * 420.0);
    float haze = mix(exp(-max(0.0, altitude) * 26.0) * layers * 0.85, 1.0, uDensity);
    light = mix(light, air, haze);
    cover = max(cover, haze);
    // 極小的雜訊，漸層才不會一階一階的
    light += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 160.0 * haze;
  }
  color = vec4(light * uLevel, cover);
}`;

export interface SkyView {
  scene: Scene;
  axes: number[];
  unit: [number, number];
  focal: number;
  level: number;
}

/** 大氣的顏色、土星環，以及天上的地球與冥衛一，蓋在星空上。programs 編譯完才能呼叫 setUp */
export async function createSky(gl: WebGL2RenderingContext) {
  const program = createProgram(gl, STAR_VERTEX, FRAGMENT);
  const [earth, ring] = await Promise.all([loadImage(earthUrl), loadImage(ringUrl)]);

  function setUp() {
    const uniforms = getUniforms(gl, program, [
      ...(["uUnit", "uAxes", "uFocal", "uLevel", "uDensity", "uHasSky", "uZenith"] as const),
      ...(["uHorizon", "uGlow", "uSun", "uBody", "uBodyRadius", "uBodyKind"] as const),
      ...(["uHasRings", "uRingTurn", "uEarth", "uRing"] as const),
    ]);
    gl.activeTexture(gl.TEXTURE0 + EARTH_UNIT);
    createSurfaceTexture(gl, earth, gl.REPEAT);
    gl.activeTexture(gl.TEXTURE0 + RING_UNIT);
    createSurfaceTexture(gl, ring, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    const emptyArray = gl.createVertexArray();

    return ({ scene, axes, unit, focal, level }: SkyView) => {
      const { sky, body, sun, hasRings } = scene;
      if (!sky && !body) return;
      gl.useProgram(program);
      gl.uniform2fv(uniforms.uUnit, unit);
      gl.uniformMatrix3fv(uniforms.uAxes, false, axes);
      gl.uniform1f(uniforms.uFocal, focal);
      gl.uniform1f(uniforms.uLevel, level);
      gl.uniform3fv(uniforms.uSun, getDirection(sun));
      gl.uniform1f(uniforms.uHasSky, sky ? 1 : 0);
      if (sky) {
        gl.uniform1f(uniforms.uDensity, sky.density);
        gl.uniform3fv(uniforms.uZenith, sky.zenith);
        gl.uniform3fv(uniforms.uHorizon, sky.horizon);
        gl.uniform3fv(uniforms.uGlow, sky.glow);
      }
      let kind = 0;
      if (body) {
        kind = body.id === "earth" ? 1 : 2;
        gl.uniform3fv(uniforms.uBody, getDirection(body));
        gl.uniform1f(uniforms.uBodyRadius, body.radius * DEGREE);
      }
      gl.uniform1i(uniforms.uBodyKind, kind);
      gl.uniform1i(uniforms.uHasRings, hasRings ? 1 : 0);
      const latitude = RING_LATITUDE * DEGREE;
      gl.uniform2f(uniforms.uRingTurn, Math.cos(latitude), Math.sin(latitude));
      gl.uniform1i(uniforms.uEarth, EARTH_UNIT);
      gl.uniform1i(uniforms.uRing, RING_UNIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(emptyArray);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  return { programs: [program], setUp };
}
