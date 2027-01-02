// uAxes 的三欄依序是畫面右方、上方與背後（赤道座標）；uForward 是飛行的方向，
// uBeta 是速度（光速為 1），uSqueeze 是 √((1 − β) ÷ (1 + β))，uGamma 是勞侖茲因子
const CAMERA = `
uniform mat3 uAxes;
uniform vec2 uUnit;
uniform float uFocal;
uniform vec3 uForward;
uniform float uBeta, uSqueeze, uGamma;`;

// 亮度相對於靜止時的變化：黑體的光經過都卜勒效應仍是黑體，溫度乘上頻率的倍數。26160 K 是 550 奈米對應的溫度
const PLANCK = `
float getPlanckRatio(float temperature, float shift) {
  float rest = exp(26160.0 / temperature) - 1.0;
  float shown = exp(min(80.0, 26160.0 / (temperature * shift))) - 1.0;
  return rest / shown;
}`;

// 靜止的方向換成看到的方向（光行差），並算出頻率的倍數
const ABERRATION = `
vec3 getShown(vec3 rest, out float shift) {
  float along = dot(rest, uForward);
  vec3 side = rest - along * uForward;
  float size = length(side);
  // tan(θ/2) 乘上 uSqueeze；用半角才不會在接近光速時失去精度
  float half_ = atan(size, 1.0 + along) ;
  float shown = 2.0 * atan(uSqueeze * tan(half_));
  // 1 ÷ (γ(1 − β cosθ′))
  float s = sin(shown * 0.5);
  shift = 1.0 / (uGamma * ((1.0 - uBeta) + uBeta * 2.0 * s * s));
  return uForward * cos(shown) + side / max(size, 1e-5) * sin(shown);
}`;

export const STAR_VERTEX = `#version 300 es
// 赤經、赤緯（弧度）、視星等、色指數
layout(location = 0) in vec4 aStar;
${CAMERA}
uniform float uScale;
out vec3 vColor;
out float vAlpha;
${PLANCK}
${ABERRATION}

float getTemperature(float colorIndex) {
  return 4600.0 * (1.0 / (0.92 * colorIndex + 1.7) + 1.0 / (0.92 * colorIndex + 0.62));
}

vec3 getHeatColor(float temperature) {
  float t = max(temperature / 100.0, 11.0);
  vec3 color = t <= 66.0
    ? vec3(1.0, 0.39008 * log(t) - 0.63184, 0.5432 * log(t - 10.0) - 1.19625)
    : vec3(1.292936 * pow(t - 60.0, -0.1332), 1.12989 * pow(t - 60.0, -0.0755), 1.0);
  return pow(clamp(color, 0.0, 1.0), vec3(1.5));
}

void main() {
  vec3 rest = vec3(cos(aStar.y) * cos(aStar.x), cos(aStar.y) * sin(aStar.x), sin(aStar.y));
  float shift;
  vec3 view = getShown(rest, shift) * uAxes;
  gl_PointSize = 0.0;
  gl_Position = vec4(9.0);
  if (view.z > -0.05) return;
  gl_Position = vec4(view.xy / -view.z * uFocal * uUnit, 0.0, 1.0);
  float temperature = getTemperature(aStar.w);
  // 星點看起來縮小成 1 ÷ shift²
  float flux = pow(10.0, -0.4 * (aStar.z - 1.0)) * getPlanckRatio(temperature, shift) / (shift * shift);
  if (flux < 0.0015) { gl_Position = vec4(9.0); return; }
  gl_PointSize = uScale * min(16.0, 2.4 + 3.6 * pow(flux, 0.36));
  vAlpha = clamp(pow(flux, 0.33) * 1.5, 0.0, 1.0);
  vColor = getHeatColor(temperature * shift);
}`;

export const STAR_FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vColor;
in float vAlpha;
out vec4 color;
void main() {
  float radius = length(gl_PointCoord * 2.0 - 1.0);
  float core = exp(-radius * radius * 5.0) - 0.0067;
  color = vec4(max(0.0, core) * vAlpha * mix(vColor, vec3(1.0), core * 0.4), 0.0);
}`;

export const LINE_VERTEX = `#version 300 es
layout(location = 0) in vec2 aPoint;
${CAMERA}
${ABERRATION}
void main() {
  vec3 rest = vec3(cos(aPoint.y) * cos(aPoint.x), cos(aPoint.y) * sin(aPoint.x), sin(aPoint.y));
  float shift;
  vec3 view = getShown(rest, shift) * uAxes;
  // 保留 w，經過背後的線才會正確裁掉
  gl_Position = vec4(view.xy * uFocal * uUnit, 0.0, -view.z);
}`;

export const LINE_FRAGMENT = `#version 300 es
precision mediump float;
uniform vec4 uColor;
out vec4 color;
void main() { color = vec4(uColor.rgb * uColor.a, uColor.a); }`;

export const SKY_VERTEX = `#version 300 es
${CAMERA}
out vec3 vDirection;
void main() {
  vec2 position = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(position, 0.0, 1.0);
  vDirection = uAxes * vec3(position / uUnit, -uFocal);
}`;

/** 銀河：由看到的方向反推靜止的方向。沒有解析的星光，亮度的倍數不必除以面積 */
export const SKY_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uMilkyWay;
${CAMERA}
${PLANCK}
in vec3 vDirection;
out vec4 color;
const float PI = 3.14159265;
// 銀河的星光混在一起，大約是 4800 K
const float TEMPERATURE = 4800.0;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 shown = normalize(vDirection);
  float along = dot(shown, uForward);
  vec3 side = shown - along * uForward;
  float size = length(side);
  float half_ = atan(size, 1.0 + along);
  float angle = 2.0 * atan(tan(min(half_, 1.5707)) / uSqueeze);
  float s = sin(half_);
  float shift = 1.0 / (uGamma * ((1.0 - uBeta) + uBeta * 2.0 * s * s));
  vec3 rest = uForward * cos(angle) + side / max(size, 1e-5) * sin(angle);
  vec2 uv = vec2(fract(0.5 - atan(rest.y, rest.x) / (2.0 * PI)),
                 0.5 - asin(clamp(rest.z, -1.0, 1.0)) / PI);
  // 前方的天空被擠在一起，取較模糊的一層才不會閃爍
  float texels = float(textureSize(uMilkyWay, 0).x) / (2.0 * PI);
  float lod = max(0.0, log2(shift * texels / uFocal));
  vec3 light = pow(textureLod(uMilkyWay, uv, lod).rgb, vec3(2.6)) * vec3(0.34, 0.37, 0.46) * 2.2;
  float ratio = getPlanckRatio(TEMPERATURE, shift);
  // 變熱偏藍、變冷偏紅
  vec3 tint = pow(vec3(shift), vec3(-0.35, 0.0, 0.3));
  light = light * min(ratio, 400.0) * clamp(tint, 0.3, 2.0) + vec3(0.0004, 0.0014, 0.0068);
  light = 1.0 - exp(-light);
  color = vec4(pow(light, vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
