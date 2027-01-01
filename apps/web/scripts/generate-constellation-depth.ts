// 重新產生星座連線與亮星的距離 src/lib/astronomy/constellation-depth.json，要先有 constellation-data.json
// 來源：HYG 4.1 恆星目錄 hygdata_v41.csv，https://github.com/astronexus/HYG-Database（CC BY-SA 4.0）
// 在儲存庫任一位置執行：node apps/web/scripts/generate-constellation-depth.ts <hygdata_v41.csv>
import { readFileSync, writeFileSync } from "node:fs";

const LIGHT_YEARS_PER_PARSEC = 3.26156;

const source = process.argv[2];
if (!source) {
  throw new Error("請指定 hygdata_v41.csv 的位置");
}
const folder = new URL("../src/lib/astronomy/", import.meta.url);
const { constellations } = JSON.parse(
  readFileSync(new URL("constellation-data.json", folder), "utf8"),
) as { constellations: { id: string; lines: string[]; stars: unknown[][] }[] };

const round = (value: number) => Math.round(value * 100) / 100;

// 星座資料的座標取到小數點後兩位，用它找出是哪一顆星；多星系統取最亮的
const [header, ...rows] = readFileSync(source, "utf8")
  .trim()
  .split("\n")
  .map((row) => row.split(",").map((value) => value.replaceAll('"', "").trim()));
const read = (row: string[], column: string) => Number(row[header.indexOf(column)]);
const catalog = new Map<string, string[]>();
for (const row of rows.sort((a, b) => read(a, "mag") - read(b, "mag"))) {
  const key = `${round(read(row, "ra") * 15)} ${round(read(row, "dec"))}`;
  if (!catalog.has(key)) catalog.set(key, row);
}

const depths = constellations.map(({ id, lines, stars }) => {
  const keys: string[] = [];
  const getIndex = (key: string) => {
    if (!keys.includes(key)) keys.push(key);
    return keys.indexOf(key);
  };
  // 亮星清單已經有距離，沿用同一個數字，頁面上才會一致
  const known = new Map<string, number>();
  for (const star of stars) {
    const key = `${star[5]} ${star[6]}`;
    getIndex(key);
    if (star[4] !== null) known.set(key, Number(star[4]));
  }
  const paths = lines.map((line) => {
    const values = line.split(" ");
    const points = values.flatMap((value, index) =>
      index % 2 === 0 ? [`${value} ${values[index + 1]}`] : [],
    );
    return points.map(getIndex).join(" ");
  });
  return {
    id,
    // 依序是赤經、赤緯、光年、視星等、色指數 B−V
    stars: keys.map((key) => {
      const row = catalog.get(key);
      if (!row) throw new Error(`${id}：找不到 ${key} 的星`);
      const lightYears =
        Math.round((known.get(key) ?? read(row, "dist") * LIGHT_YEARS_PER_PARSEC) * 10) / 10;
      return `${key} ${lightYears} ${round(read(row, "mag"))} ${round(read(row, "ci"))}`;
    }),
    // 連線經過的星，以上面的順序表示
    lines: paths,
  };
});
writeFileSync(new URL("constellation-depth.json", folder), `${JSON.stringify(depths, null, 2)}\n`);
console.log(`已寫入 ${depths.length} 個星座`);
