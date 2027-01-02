import { createRandom } from "@/lib/random";

import { HORIZON } from "./city-scene";

// 座標以地平線為 0，畫面較短的一邊是 100；寬度足夠最寬的螢幕
const HALF_WIDTH = 420;
const BOTTOM = 120;

interface Buildings {
  // 牆面與亮著的窗戶
  walls: string;
  windows: string;
}

interface Style {
  width: [number, number];
  height: [number, number];
  // 兩棟之間最多隔多遠
  gap: number;
  // 亮著燈的窗戶占多少
  lit: number;
}

const between = ([low, high]: [number, number], ratio: number) => low + (high - low) * ratio;

/** 固定順序的亂數排出的房子，屋頂有水塔、樓梯間與天線；每次畫出來都相同 */
function getBuildings(seed: number, { width, height, gap, lit }: Style): Buildings {
  const random = createRandom(seed);
  let walls = "";
  let windows = "";
  let x = -HALF_WIDTH;
  while (x < HALF_WIDTH) {
    const w = between(width, random());
    // 多數的房子不高，少數特別高
    const h = between(height, random() ** 2.4);
    const left = x.toFixed(1);
    walls += `M${left} ${BOTTOM}V${(-h).toFixed(1)}h${w.toFixed(1)}V${BOTTOM}z`;
    const roof = (at: number, wide: number, tall: number) => {
      walls += `M${(x + w * at).toFixed(1)} ${(0.1 - h).toFixed(1)}v${(-tall).toFixed(1)}h${wide}v${tall.toFixed(1)}z`;
    };
    if (random() < 0.7) roof(0.12, 1.6, 0.8 + random());
    if (random() < 0.5) roof(0.62, 0.9, 1.2);
    if (random() < 0.35) roof(0.45, 0.16, 2 + h * 0.14);
    // 整棟的燈有多有少
    const building = lit * (0.3 + 1.4 * random());
    for (let y = 1 - h; y < 2; y += 1.15) {
      for (let column = x + 0.6; column < x + w - 0.8; column += 0.95) {
        if (random() < building) windows += `M${column.toFixed(1)} ${y.toFixed(1)}h.5v.5h-.5z`;
      }
    }
    x += w + gap * random();
  }
  return { walls, windows };
}

const FAR_CITY = getBuildings(7, { width: [3, 8], height: [6, 28], gap: 1, lit: 0.1 });
const CITY = getBuildings(21, { width: [4, 10], height: [3, 19], gap: 2, lit: 0.24 });
const TOWN = getBuildings(5, { width: [3, 6], height: [1.6, 5], gap: 6, lit: 0.22 });

/** 幾個不同寬窄的起伏疊成的山 */
function getRidge(height: number, phase: number): string {
  const points = Array.from({ length: (HALF_WIDTH * 2) / 5 + 1 }, (_, index) => {
    const x = index * 5 - HALF_WIDTH;
    const wave =
      0.55 * Math.sin(x / 37 + phase) +
      0.3 * Math.sin(x / 14 + phase * 2) +
      0.15 * Math.sin(x / 6 + phase * 5);
    return `L${x} ${(-height * (1 + 0.6 * wave)).toFixed(1)}`;
  });
  return `M${-HALF_WIDTH} ${BOTTOM}${points.join("")}L${HALF_WIDTH} ${BOTTOM}z`;
}

const FAR_RIDGE = getRidge(7, 1);
const NEAR_RIDGE = getRidge(2.5, 4);

/** 稜線上高高低低的針葉樹 */
function getTrees(): string {
  const random = createRandom(11);
  let path = "";
  for (let x = -HALF_WIDTH; x < HALF_WIDTH; x += 1 + 4 * random() ** 2) {
    // 一叢一叢的，不是整排
    const height = 2.5 + (5 + 5 * Math.sin(x / 23)) * random();
    const half = height * 0.16;
    const foot = 4;
    path += `M${x.toFixed(1)} ${(-height).toFixed(1)}l${half.toFixed(2)} ${(height * 0.45).toFixed(2)}h${(-half * 0.4).toFixed(2)}l${(half * 0.9).toFixed(2)} ${(height * 0.55).toFixed(2)}v${foot}h${(-half * 3).toFixed(2)}v${-foot}l${(half * 0.9).toFixed(2)} ${(-height * 0.55).toFixed(2)}h${(-half * 0.4).toFixed(2)}z`;
  }
  return path;
}

const TREES = getTrees();

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** 地平線上的樓房、房子與山，光害愈少樓房沉得愈低；都是示意 */
export function Skyline({ faintest }: { faintest: number }) {
  const farCity = clamp((6.1 - faintest) / 1.6);
  const city = clamp((5.3 - faintest) / 1.1);
  const town = clamp((6.9 - faintest) / 0.7);
  const mountain = clamp((faintest - 4.6) / 1.6);
  const trees = clamp((faintest - 5.9) / 1);
  const sink = (shown: number, depth: number) => `translate(0 ${((1 - shown) * depth).toFixed(2)})`;

  return (
    <svg
      viewBox="-50 -50 100 100"
      aria-hidden
      className="absolute inset-0 size-full animate-in overflow-visible fade-in duration-1000"
    >
      <g transform={`translate(0 ${HORIZON})`}>
        <path
          d={FAR_RIDGE}
          transform={sink(mountain, 10)}
          className="fill-[color-mix(in_oklab,var(--background),var(--constellation)_12%)]"
        />
        <g transform={sink(farCity, 32)}>
          <path
            d={FAR_CITY.walls}
            className="fill-[color-mix(in_oklab,var(--background),var(--moon)_22%)]"
          />
          <path d={FAR_CITY.windows} className="fill-moon opacity-50" />
        </g>
        <g transform={sink(city, 24)}>
          <path
            d={CITY.walls}
            className="fill-[color-mix(in_oklab,var(--background),var(--constellation)_8%)]"
          />
          <path d={CITY.windows} className="fill-moon opacity-90" />
        </g>
        <g transform={sink(town, 9)}>
          <path
            d={TOWN.walls}
            className="fill-[color-mix(in_oklab,var(--background),var(--constellation)_4%)]"
          />
          <path d={TOWN.windows} className="fill-moon" />
        </g>
        <path d={TREES} transform={sink(trees, 16)} className="fill-background" />
        <path
          d={NEAR_RIDGE}
          transform={`translate(0 ${(3.5 - mountain * 2).toFixed(2)})`}
          className="fill-background"
        />
      </g>
    </svg>
  );
}
