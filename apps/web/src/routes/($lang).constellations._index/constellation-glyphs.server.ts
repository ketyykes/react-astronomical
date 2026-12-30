import constellationData from "@/lib/astronomy/constellation-data.json";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";

// 與 constellation-row.tsx 的 viewBox 相同；座標取整數以縮小 HTML
const GLYPH_SIZE = 40;
// 四周留給線條與圓點的空間
const PADDING = 3;

const DEGREE = Math.PI / 180;

function getRange(values: number[]): [number, number] {
  return [Math.min(...values), Math.max(...values)];
}

/** 縮小的星座連線，北在上、東在左；只求看得出形狀，因此用最簡單的正射投影 */
function buildGlyph(lines: string[], [centerRa, centerDec]: number[]): string {
  const [sinCenter, cosCenter] = [Math.sin(centerDec * DEGREE), Math.cos(centerDec * DEGREE)];
  const project = (ra: number, dec: number) => {
    const angle = (ra - centerRa) * DEGREE;
    const [sinDec, cosDec] = [Math.sin(dec * DEGREE), Math.cos(dec * DEGREE)];
    return {
      x: -cosDec * Math.sin(angle),
      y: sinCenter * cosDec * Math.cos(angle) - cosCenter * sinDec,
    };
  };
  const shapes = lines.map((line) => {
    const values = line.split(" ").map(Number);
    return Array.from({ length: values.length / 2 }, (_, index) =>
      project(values[index * 2], values[index * 2 + 1]),
    );
  });

  // 依連線的範圍放大並置中，每個圖示一樣大
  const points = shapes.flat();
  const [left, right] = getRange(points.map(({ x }) => x));
  const [top, bottom] = getRange(points.map(({ y }) => y));
  const scale = (GLYPH_SIZE - PADDING * 2) / Math.max(right - left, bottom - top);
  const place = (value: number, middle: number) =>
    Math.round(GLYPH_SIZE / 2 + (value - middle) * scale);

  return shapes
    .map((shape) => {
      const coordinates = shape.map(
        ({ x, y }) => `${place(x, (left + right) / 2)} ${place(y, (top + bottom) / 2)}`,
      );
      return `M${coordinates.join(" ")}`;
    })
    .join("");
}

/** 由幾顆星連成的封閉圖形，例如夏季大三角 */
export function buildPatternGlyph(
  stars: { rightAscension: number; declination: number }[],
): string {
  const line = [...stars, stars[0]].flatMap((star) => [star.rightAscension, star.declination]);
  // 以第一顆星為中心投影，跨過赤經 0 度時也不會斷開
  return buildGlyph([line.join(" ")], [stars[0].rightAscension, stars[0].declination]);
}

let glyphs: Map<IauConstellationId, string> | undefined;

/** 各星座的小圖路徑；第一次使用時才計算 */
export function getGlyphs(): Map<IauConstellationId, string> {
  glyphs ??= new Map(
    constellationData.constellations.map(({ id, lines, center }) => [
      id as IauConstellationId,
      buildGlyph(lines, center),
    ]),
  );
  return glyphs;
}
