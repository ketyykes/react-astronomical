// 重新產生福衛五號發射的飛行紀錄 src/routes/($lang).launches/live-ride/ride-track.json
// 用法：node apps/web/scripts/generate-launch-track.ts，再以 vp check --fix 整理格式
// 來源是 SpaceX 直播畫面上的高度與速度，由 shahar603/Telemetry-Data 整理（公開領域）：https://github.com/shahar603/Telemetry-Data
// 直播沒有寫飛了多遠，由水平速度推算，並換算成沿地面的距離
import { writeFileSync } from "node:fs";

const SOURCE =
  "https://raw.githubusercontent.com/shahar603/Telemetry-Data/master/FormoSat-5/JSON/analysed.json";
const EARTH = 6371;
// 幾秒取一筆；起飛後變化快，取得密一點
const STEPS = [
  { from: 0, step: 5 },
  { from: 60, step: 10 },
  { from: 200, step: 20 },
  { from: 540, step: 5 },
  // 引擎在 558 秒關掉，速度在這裡轉折
  { from: 558, step: 2 },
  { from: 560, step: 5 },
];
// 紀錄到 569 秒；之後引擎已經關掉，高度與速度不變，推算到衛星分離
const LAST = 565;
const END = 705;

interface Record {
  time: number[];
  // 公尺／秒
  velocity: number[];
  // 公里
  altitude: number[];
  // 水平方向的速度（公尺／秒）
  velocity_x: number[];
  // 飛行方向和地面的夾角（度）
  angle: number[];
}

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`飛行紀錄回傳 ${response.status}`);
const record = (await response.json()) as Record;
const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** 在某個高度水平前進時，腳下的地面移動多少 */
const toGround = (distance: number, altitude: number) => (distance * EARTH) / (EARTH + altitude);

const ground: number[] = [];
let moved = 0;
for (const [time, speed] of record.velocity_x.entries()) {
  // 起飛後 1 分鐘內幾乎是垂直的，水平速度只有雜訊
  if (time >= 60) moved += toGround(speed / 1000, record.altitude[time]);
  ground.push(moved);
}

const rows: number[][] = [];
for (const [index, { from, step }] of STEPS.entries()) {
  const to = STEPS[index + 1]?.from ?? LAST + 1;
  for (let time = from; time < to; time += step) {
    rows.push([
      time,
      round(record.altitude[time], 2),
      round(record.velocity[time], 0),
      round(ground[time], 2),
      round(Math.max(0, record.angle[time]), 1),
    ]);
  }
}
const [, altitude, speed, downrange] = rows.at(-1)!;
const rest = toGround((speed / 1000) * (END - LAST), altitude);
rows.push([END, altitude, speed, round(downrange + rest, 2), 0]);

const output = new URL("../src/routes/($lang).launches/live-ride/ride-track.json", import.meta.url);
writeFileSync(output, JSON.stringify(rows));
console.log(`${rows.length} 筆`);
