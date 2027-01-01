// 鏡頭：uCenter 是太陽系的中心在畫面上的位置、uUnit 是一個單位的大小（都以裁切空間表示）
export const CAMERA = `
uniform mat3 uAxes;
uniform vec2 uCenter, uUnit;
uniform float uFocal;`;

/** 太陽與行星：以中心為準的方形，vPosition 以天體的半徑為 1 */
export const BODY_VERTEX = `#version 300 es
${CAMERA}
uniform vec2 uPosition;
uniform float uRadius, uExtent;
out vec2 vPosition;
void main() {
  vPosition = vec2(gl_VertexID % 2 == 0 ? -1.0 : 1.0, gl_VertexID < 2 ? -1.0 : 1.0) * uExtent;
  gl_Position = vec4(uCenter + (uPosition + vPosition * uRadius) * uUnit, 0.0, 1.0);
}`;

export const PLANET_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uSurface, uRing;
// 天體的三個軸（經度 0 度、東經 90 度、北極）與太陽的方向，都以畫面的右、上、朝向鏡頭表示
uniform mat3 uBody;
uniform vec3 uSun, uHaze;
uniform float uPixels, uAmbient;
uniform bool uHasRing;
// 沿著自轉軸要拉長多少才是正球，例如 0.1；沒有設定時是 0
uniform float uStretch;
// 環接近側面時，至少當成傾斜這麼多來畫，才不會細到看不見；沒有設定時是 0
uniform float uMinTilt;
in vec2 vPosition;
out vec4 color;
const float PI = 3.14159265;
// 環的貼圖由內到外涵蓋的範圍，以土星的赤道半徑為 1；依恩克環縫與卡西尼縫的位置對出
const vec2 RING = vec2(1.154, 2.340);

// slope 是畫面上移動一個單位時，環上的距離變多少
vec4 getRing(float radius, float slope) {
  float position = (radius - RING.x) / (RING.y - RING.x);
  if (position < 0.0 || position > 1.0) return vec4(0.0);
  float level = max(0.0, log2(float(textureSize(uRing, 0).x) / ((RING.y - RING.x) * uPixels) * slope));
  vec4 ring = textureLod(uRing, vec2(position, 0.5), level);
  return vec4(ring.rgb * 1.9, ring.a);
}

// 把扁球拉成正球，在正球上計算相交與影子
vec3 toSphere(vec3 point) {
  return point + uBody[2] * dot(point, uBody[2]) * uStretch;
}

// 從這裡往太陽看，離正球的中心多遠
float getMiss(vec3 point) {
  vec3 origin = toSphere(point), line = normalize(toSphere(uSun));
  return length(origin - line * dot(origin, line));
}

void main() {
  // 視線最靠近中心的地方，以及和表面相交的深度
  vec3 origin = toSphere(vec3(vPosition, 0.0)), line = toSphere(vec3(0.0, 0.0, 1.0));
  float middle = -dot(origin, line) / dot(line, line);
  float radius = length(origin + line * middle);
  float edge = clamp((1.0 - radius) * uPixels + 0.5, 0.0, 1.0);
  vec4 result = vec4(0.0);
  float depth = sqrt(max(0.0, 1.0 - radius * radius));
  float front = middle + depth / length(line);

  if (edge > 0.0) {
    vec3 point = vec3(vPosition, front);
    vec3 normal = normalize(toSphere(toSphere(point)));
    vec3 ground = normal * uBody;
    vec2 uv = vec2(atan(ground.y, ground.x) / (2.0 * PI) + 0.5,
                   0.5 - atan(ground.z, length(ground.xy)) / PI);
    float texels = float(textureSize(uSurface, 0).y) / (PI * uPixels);
    vec3 surface = pow(textureLod(uSurface, uv, max(0.0, log2(texels / sqrt(max(depth, 0.05))))).rgb, vec3(2.2));
    float facing = dot(normal, uSun);
    float daylight = smoothstep(-0.05, 0.12, facing) * (0.12 + 0.88 * max(0.0, facing));
    if (uHasRing) {
      // 環的影子落在土星上
      float toPlane = -dot(point, uBody[2]) / dot(uSun, uBody[2]);
      if (toPlane > 0.0) daylight *= 1.0 - 0.75 * getRing(length(point + uSun * toPlane), 1.0).a;
    }
    vec3 light = surface * (uAmbient + (1.25 - uAmbient) * daylight);
    // 大氣在邊緣透出的光
    light += uHaze * pow(1.0 - depth, 3.0) * smoothstep(-0.25, 0.5, facing);
    result = vec4(pow(light, vec3(1.0 / 2.2)) * edge, edge);
  }

  if (uHasRing) {
    vec3 pole = uBody[2];
    float tilt = (pole.z < 0.0 ? -1.0 : 1.0) * max(abs(pole.z), uMinTilt);
    float z = abs(tilt) < 1e-3 ? 1e3 : -dot(vPosition, pole.xy) / tilt;
    vec3 point = vec3(vPosition, z);
    float away = length(point);
    float slope = uMinTilt > 0.0 ? length(vPosition - pole.xy * z / tilt) / away : 1.0;
    vec4 ring = getRing(away, slope);
    if (ring.a > 0.0 && (z > front || radius > 1.0 - 0.5 / uPixels)) {
      float along = dot(point, uSun);
      // 影子的邊緣稍微柔化，影子裡留一點散射的光
      float shadow = along < 0.0 ? smoothstep(1.03, 0.94, getMiss(point)) : 0.0;
      // 太陽與鏡頭在環的兩側時，看到的是透過來的光，比較暗
      float side = dot(uSun, pole) * pole.z > 0.0 ? 1.0 : 0.45;
      vec3 light = ring.rgb * mix(side, 0.12, shadow);
      result = vec4(light * ring.a, ring.a) + result * (1.0 - ring.a);
    }
  }
  color = result;
}`;
