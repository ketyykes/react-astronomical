export const SCREEN_VERTEX = `#version 300 es
out vec2 vPosition;
void main() {
  vPosition = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(vPosition, 0.0, 1.0);
}`;

const NOISE = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x),
             mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), f.x), f.y);
}`;

// 鏡頭：uAxes 的三欄是畫面右方、上方與背後（東、北、天頂）；uCenter 是看的方向在畫面上的位置、
// uUnit 是一個 CSS 像素的大小（都以裁切空間表示）、uFocal 是焦距
const CAMERA = `
uniform mat3 uAxes;
uniform vec2 uCenter, uUnit;
uniform float uFocal;`;

/** 極光：沿視線穿過 95 至 400 公里高的大氣，把每一段的光加起來 */
export const AURORA_FRAGMENT = `#version 300 es
precision highp float;
${CAMERA}
// 極光帶的範圍（公里），往極點方向為正
uniform vec2 uBand;
// 1 是北方，-1 是南方
uniform float uPole;
uniform float uStrength, uVisibility, uTime;
in vec2 vPosition;
out vec4 color;

const float EARTH = 6371.0;
const int STEPS = 56;
// 簾幕之間的距離與厚度（公里）
const float SPACING = 150.0;
const float THICKNESS = 5.0;
// 最外側的簾幕離極光帶邊緣多遠，彎曲時才不會超出去（公里）
const float MARGIN = 80.0;
${NOISE}

void main() {
  vec3 ray = normalize(uAxes * vec3((vPosition - uCenter) / uUnit, -uFocal));
  float rise = ray.z;
  if (rise < -0.02) { color = vec4(0.0); return; }
  float run = length(ray.xy);
  // x 往東、y 往極點
  vec2 heading = vec2(ray.x, ray.y * uPole) / max(run, 1e-4);
  float drop = EARTH * rise;

  // 每個像素的取樣位置錯開，才不會出現一層層的條紋；相鄰的像素分散得平均，放大時會互相抵銷
  float jitter = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  float storm = smoothstep(0.35, 0.8, uStrength);
  // 強的時候光往上伸得更高
  float fade = mix(12.0, 46.0, uStrength);
  vec3 light = vec3(0.0);
  float before = -1.0;
  vec2 previous = vec2(0.0);

  for (int i = 0; i < STEPS; i++) {
    float t = (float(i) + jitter) / float(STEPS);
    float height = 95.0 + 305.0 * t * t;
    // 視線到達這個高度時走了多遠、在地面上的哪裡，計入地球的弧度
    float along = -drop + sqrt(drop * drop + 2.0 * EARTH * height + height * height);
    float ground = EARTH * atan(along * run, EARTH + along * rise);
    vec2 spot = heading * ground;
    if (before < 0.0) { before = along; previous = spot; continue; }
    float segment = along - before;
    float stride = abs(spot.y - previous.y);
    before = along;
    previous = spot;
    // 離極光帶還很遠，彎曲之後也碰不到
    if (spot.y + 170.0 + 2.0 * stride < uBand.x || spot.y - 420.0 - 2.0 * stride > uBand.y) continue;

    // 大的彎曲加上小的皺摺，慢慢飄動
    float drift = uTime * 0.02;
    vec2 folded = spot;
    folded.y += 120.0 * (noise(vec2(spot.x / 420.0 + drift, 3.0)) - 0.5)
              + 64.0 * (noise(vec2(spot.x / 95.0 - drift * 2.3, spot.y / 260.0)) - 0.5);
    folded.x += 46.0 * (noise(vec2(spot.x / 60.0, spot.y / 46.0 + drift * 1.7)) - 0.5);

    float index = round((folded.y - uBand.x - MARGIN) / SPACING);
    float center = uBand.x + MARGIN + index * SPACING;
    // 極光帶的兩側慢慢變暗
    float inside = smoothstep(uBand.x - 30.0, uBand.x + 40.0, center)
                 * (1.0 - smoothstep(uBand.y - 80.0, uBand.y + 160.0, center));
    if (inside <= 0.0) continue;

    // 視線斜著走時一步跨得很遠，簾幕跟著變寬變淡，才不會漏掉
    float width = sqrt(THICKNESS * THICKNESS + stride * stride * 0.5);
    float offset = (folded.y - center) / width;
    float sheet = exp(-offset * offset) * THICKNESS / width;
    // 簾幕外還有一層很淡的光
    float haze = 0.016 * exp(-pow((folded.y - center) / 60.0, 2.0));

    // 一條條直立的光束，和沿著簾幕時亮時暗的一段段
    float seed = index * 17.0;
    float rays = noise(vec2(folded.x / 5.0 + uTime * 0.35, seed + uTime * 0.12));
    rays = mix(0.6, 0.15 + 2.1 * rays * rays, exp(-stride / 45.0));
    float patchy = smoothstep(0.22, 0.75, noise(vec2(folded.x / 210.0 - uTime * 0.03, seed + uTime * 0.02)));
    float density = (sheet * rays + haze) * patchy * inside * segment / THICKNESS;

    float top = fade * (0.6 + 0.9 * patchy);
    float green = smoothstep(95.0, 107.0, height) * exp(-max(0.0, height - 107.0) / top);
    float red = exp(-pow((height - 235.0) / 75.0, 2.0)) * (0.012 + 0.16 * storm);
    float violet = exp(-pow((height - 99.0) / 6.0, 2.0)) * storm;
    light += density * (green * vec3(0.10, 1.0, 0.36) + red * vec3(1.0, 0.10, 0.24)
                        + violet * vec3(0.62, 0.22, 0.95));
  }

  // 接近地平線時，光要穿過更厚的大氣
  light *= exp(-0.11 / max(rise, 0.035)) * smoothstep(-0.02, 0.03, rise);
  light *= mix(0.15, 1.5, pow(uStrength, 1.25)) * uVisibility;
  // 壓到 0 至 1，太亮的地方才會偏白而不是切平
  light += dot(light, vec3(0.25, 0.5, 0.25)) * 0.06;
  color = vec4(sqrt(1.0 - exp(-light)), 1.0);
}`;

/** 合成：把極光加在星空上，地平線以下是樹影與湖面的倒影 */
export const SCENE_FRAGMENT = `#version 300 es
precision highp float;
${CAMERA}
uniform sampler2D uAurora;
uniform float uTime;
// 1 是北方，-1 是南方
uniform float uPole;
in vec2 vPosition;
out vec4 color;
${NOISE}

const float PI = 3.14159265;

vec3 getLight(vec3 ray) {
  // 反方向轉回畫面上的位置（正交矩陣反過來乘就是反矩陣）
  vec3 view = ray * uAxes;
  vec2 position = uCenter + view.xy / max(1e-3, -view.z) * uFocal * uUnit;
  // 相鄰 3×3 點的取樣位置剛好平均分散，因此取 3 個點寬的平均，才不會留下波紋；
  // 每個方向用兩次內插，權重合起來等於四個點
  vec2 size = vec2(textureSize(uAurora, 0));
  vec2 place = (position * 0.5 + 0.5) * size - 0.5;
  vec2 rest = fract(place), base = floor(place) + 0.5;
  vec2 before = (base - 1.0 + 1.0 / (2.0 - rest)) / size, after = (base + 1.0 + rest / (1.0 + rest)) / size;
  vec2 left = (2.0 - rest) / 3.0, right = (1.0 + rest) / 3.0;
  vec3 value = left.y * (left.x * texture(uAurora, before).rgb + right.x * texture(uAurora, vec2(after.x, before.y)).rgb)
             + right.y * (left.x * texture(uAurora, vec2(before.x, after.y)).rgb + right.x * texture(uAurora, after).rgb);
  return value * value;
}

/** 某個方位的針葉樹林有多高（弧度） */
float getTreeline(float azimuth) {
  float hill = 0.020 * noise(vec2(azimuth * 2.2, 1.0)) + 0.010 * noise(vec2(azimuth * 7.0, 5.0));
  float line = hill * 0.9;
  for (float layer = 0.0; layer < 2.0; layer++) {
    float scale = mix(34.0, 58.0, layer);
    float x = azimuth * scale + layer * 13.7;
    float cell = floor(x);
    float size = hash(vec2(cell, layer + 2.0));
    float side = abs(fract(x) - 0.5) * 2.0;
    float branch = 0.22 * (fract(side * 6.0) - 0.5);
    float tree = (0.022 + 0.062 * size * size) * max(0.0, 1.0 - side * 1.6 - branch * step(0.1, side));
    line = max(line, hill * 0.7 + tree);
  }
  return line;
}

void main() {
  vec3 ray = normalize(uAxes * vec3((vPosition - uCenter) / uUnit, -uFocal));
  float altitude = asin(clamp(ray.z, -1.0, 1.0));
  // 一開始面對的極點在正中央，接縫放在背後
  float azimuth = atan(ray.x * uPole, ray.y * uPole) + PI;
  float grain = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  float pixel = 1.0 / (uFocal / (fwidth(vPosition.x) / uUnit.x));

  if (altitude >= 0.0) {
    vec3 light = getLight(ray);
    vec3 glow = pow(light, vec3(1.0 / 2.2)) + grain;
    // 亮的極光會蓋過暗的星星
    float cover = clamp(dot(light, vec3(0.4)), 0.0, 0.8);
    color = vec4(max(glow, 0.0), cover);
    // 樹最高大約 0.12 弧度，再往上就不必算
    if (altitude < 0.14) {
      float trees = smoothstep(-pixel, pixel, getTreeline(azimuth) - altitude);
      vec3 ground = vec3(0.004, 0.008, 0.012) + getLight(normalize(vec3(ray.xy, 0.12))) * 0.012;
      color = mix(color, vec4(pow(ground, vec3(1.0 / 2.2)), 1.0), trees);
    }
    return;
  }

  // 湖面：近處的波紋大、遠處細，倒影上下拉長
  float depth = -ray.z;
  vec2 water = ray.xy / max(depth, 0.004);
  float ripple = noise(water * vec2(1.3, 3.0) + vec2(uTime * 0.10, uTime * 0.25))
               + 0.5 * noise(water * vec2(4.0, 9.0) - vec2(uTime * 0.2, uTime * 0.4)) - 0.75;
  float tilt = ripple * 0.06 * smoothstep(0.0, 0.25, depth);
  float mirrored = max(0.002, -altitude + tilt);
  vec3 up = vec3(normalize(ray.xy) * cos(mirrored), sin(mirrored));
  float trees = smoothstep(-0.003, 0.003, getTreeline(azimuth + ripple * 0.004) - mirrored);
  vec3 light = getLight(up) * mix(0.62, 0.30, smoothstep(0.0, 0.6, depth));
  light = mix(light, light * 0.05, trees) + vec3(0.0012, 0.0026, 0.0052);
  color = vec4(pow(light, vec3(1.0 / 2.2)) + grain, 1.0);
}`;
