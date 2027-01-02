// 重新產生時間膨脹頁即時星空的星座連線 src/routes/($lang).time-dilation/live-window/constellation-lines.bin
// 於儲存庫任一位置執行：node apps/web/scripts/generate-constellation-lines.ts
// 連線取自 constellation-data.json（d3-celestial，授權見 src/lib/astronomy/star-data.LICENSE）
import { readFileSync, writeFileSync } from "node:fs";

const source = new URL("../src/lib/astronomy/constellation-data.json", import.meta.url);
const output = new URL(
  "../src/routes/($lang).time-dilation/live-window/constellation-lines.bin",
  import.meta.url,
);

const { constellations } = JSON.parse(readFileSync(source, "utf8")) as {
  constellations: { lines: string[] }[];
};
// 每一段的兩端依序是赤經（uint16）與赤緯（int16），J2000
const points: [number, number][] = [];
for (const line of constellations.flatMap(({ lines }) => lines)) {
  const numbers = line.split(" ").map(Number);
  for (let index = 2; index < numbers.length; index += 2) {
    points.push([numbers[index - 2], numbers[index - 1]], [numbers[index], numbers[index + 1]]);
  }
}
const view = new DataView(new ArrayBuffer(points.length * 4));
for (const [index, [ra, dec]] of points.entries()) {
  view.setUint16(index * 4, Math.round((ra / 360) * 65535), true);
  view.setInt16(index * 4 + 2, Math.round((dec / 90) * 32767), true);
}
writeFileSync(output, Buffer.from(view.buffer));
console.log(points.length / 2, "段", view.byteLength, "位元組");
