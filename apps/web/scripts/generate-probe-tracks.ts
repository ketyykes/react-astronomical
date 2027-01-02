// 重新產生五艘深空探測器從發射到 2035 年的路線 src/routes/($lang).probes/live-flight/probe-tracks.json
// 需要網路：node apps/web/scripts/generate-probe-tracks.ts（在代理後面時加上 NODE_USE_ENV_PROXY=1）
// 來源：JPL Horizons（https://ssd.jpl.nasa.gov/horizons/）；日心的 ICRF 赤道座標，單位是 AU 與 AU／日
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Horizons 的編號，以及開始有資料的日期（發射的隔天）
const PROBES = {
  "voyager-1": { command: "-31", start: "1977-09-06" },
  "voyager-2": { command: "-32", start: "1977-08-21" },
  "pioneer-10": { command: "-23", start: "1972-03-04" },
  "pioneer-11": { command: "-24", start: "1973-04-07" },
  "new-horizons": { command: "-98", start: "2006-01-20" },
};
const STOP = "2035-01-01";
// 只留下內插需要的點：位置和每天的資料最多差這麼多（AU）
const MAX_ERROR = 0.004;
// 速度最多差這麼多（AU／日，約每秒 0.05 公里）；飛掠行星時變化很快，點要密一些
const MAX_SPEED_ERROR = 0.00003;

// 從 1970 年起的天數、位置與速度
type State = [day: number, ...values: number[]];

async function fetchStates(command: string, start: string): Promise<State[]> {
  const url = new URL("https://ssd.jpl.nasa.gov/api/horizons.api");
  const settings = {
    COMMAND: command,
    EPHEM_TYPE: "VECTORS",
    CENTER: "500@10",
    START_TIME: start,
    STOP_TIME: STOP,
    STEP_SIZE: "1d",
    REF_PLANE: "FRAME",
    VEC_TABLE: "2",
    CSV_FORMAT: "YES",
    OUT_UNITS: "AU-D",
  };
  url.searchParams.set("format", "text");
  for (const [name, value] of Object.entries(settings)) url.searchParams.set(name, `'${value}'`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Horizons 回傳 ${response.status}`);
  const table = /\$\$SOE\n([^$]+)\$\$EOE/.exec(await response.text())?.[1];
  if (!table) throw new Error(`Horizons 沒有 ${command} 的資料`);
  return table
    .trim()
    .split("\n")
    .map((line) => {
      const columns = line.split(",");
      return [Number(columns[0]) - 2_440_587.5, ...columns.slice(2, 8).map(Number)];
    });
}

/** 兩點三次埃爾米特內插的位置與速度 */
function interpolate(from: State, to: State, day: number): number[] {
  const span = to[0] - from[0];
  const s = (day - from[0]) / span;
  const spot = [1, 2, 3].map(
    (axis) =>
      (2 * s ** 3 - 3 * s ** 2 + 1) * from[axis] +
      (s ** 3 - 2 * s ** 2 + s) * span * from[axis + 3] +
      (3 * s ** 2 - 2 * s ** 3) * to[axis] +
      (s ** 3 - s ** 2) * span * to[axis + 3],
  );
  const speed = [1, 2, 3].map(
    (axis) =>
      ((6 * s - 6 * s ** 2) * (to[axis] - from[axis])) / span +
      (3 * s ** 2 - 4 * s + 1) * from[axis + 3] +
      (3 * s ** 2 - 2 * s) * to[axis + 3],
  );
  return [...spot, ...speed];
}

function isClose(states: State[], from: number, to: number): boolean {
  for (let index = from + 1; index < to; index++) {
    const errors = interpolate(states[from], states[to], states[index][0]).map(
      (value, axis) => value - states[index][axis + 1],
    );
    if (Math.hypot(...errors.slice(0, 3)) > MAX_ERROR) return false;
    if (Math.hypot(...errors.slice(3)) > MAX_SPEED_ERROR) return false;
  }
  return true;
}

/** 從每個點往後找最遠仍然準確的點 */
function simplify(states: State[]): State[] {
  const kept = [states[0]];
  let from = 0;
  while (from < states.length - 1) {
    let step = 1;
    while (from + step * 2 < states.length && isClose(states, from, from + step * 2)) step *= 2;
    let [near, far] = [step, Math.min(step * 2, states.length - from)];
    while (far - near > 1) {
      const middle = (near + far) >> 1;
      if (isClose(states, from, from + middle)) near = middle;
      else far = middle;
    }
    from += near;
    kept.push(states[from]);
  }
  return kept.map(([day, ...values]) => [
    day,
    ...values.map((value, index) => Number(value.toFixed(index < 3 ? 4 : 7))),
  ]);
}

const tracks: Record<string, State[]> = {};
for (const [id, { command, start }] of Object.entries(PROBES)) {
  const states = await fetchStates(command, start);
  tracks[id] = simplify(states);
  console.log(`${id}　${states.length} 筆取 ${tracks[id].length} 筆`);
}
writeFileSync(
  fileURLToPath(
    new URL("../src/routes/($lang).probes/live-flight/probe-tracks.json", import.meta.url),
  ),
  `${JSON.stringify(tracks)}\n`,
);
