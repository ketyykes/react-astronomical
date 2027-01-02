import type { ReactNode } from "react";

import { JupiterDisc } from "@/components/scale-glyph";
import type { ScaleObjectId } from "@/lib/physics/cosmic-scale";
import { createRandom } from "@/lib/random";

import { EARTH_LAND_PATH, TAIWAN_PATH } from "./outlines";

// 所有圖形的直徑（或最長的一邊）都是 1，由外層的 transform 放大。
// 站在地面上的以底部中央為原點，其他的以中心為原點，左緣最突出的地方要靠近水平中軸：
// 停在前一站時，只看得到這個圖形中軸附近的左緣

// 線寬與星點不隨縮放改變
const HAIRLINE = "fill-none [vector-effect:non-scaling-stroke]";
const DOTS = `${HAIRLINE} [stroke-linecap:round]`;
// 即時畫面的背景是日落後的天空，地面上的東西只看得到輪廓
const SILHOUETTE = "not-print:group-has-[canvas]/space:fill-[oklch(0.12_0.02_262)]";
const DAYLIGHT = "not-print:group-has-[canvas]/space:hidden";
// 老年恆星聚集的星系中心
const GALAXY_CORE = "fill-[oklch(0.85_0.1_88)]";

type Point = [x: number, y: number];

function format(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/** 長度為零的線段加上圓頭，畫出來就是圓點；一條路徑可以畫很多顆 */
function toDots(points: Point[]): string {
  return points.map(([x, y]) => `M${format(x)} ${format(y)}h0`).join("");
}

function scatter(count: number, seed: number, getPoint: (random: () => number) => Point): Point[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => getPoint(random));
}

/** 半徑在 inner 到 outer 之間的點；power 愈大愈集中在內側 */
function scatterRing(count: number, seed: number, inner: number, outer: number, power = 0.5) {
  return scatter(count, seed, (random) => {
    const angle = random() * 2 * Math.PI;
    const radius = inner + (outer - inner) * random() ** power;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

function getMiddle([x1, y1]: Point, [x2, y2]: Point): Point {
  return [(x1 + x2) / 2, (y1 + y2) / 2];
}

/** 以 control 為控制點、停在 end 的曲線；依序接到相鄰兩點的中點，整條線就會平滑 */
function toCurve(control: Point, end: Point): string {
  return `Q${[...control, ...end].map(format).join(" ")}`;
}

/** 不規則的雲塊：半徑隨角度起伏，最長的一邊正好是 size；roughness 愈大起伏愈明顯 */
function toCloud(seed: number, size = 1, roughness = 0.12, scaleY = 1): string {
  const random = createRandom(seed);
  const waves = [2, 3, 5, 8, 13].map((frequency) => ({
    frequency,
    height: (roughness * (0.6 + 0.4 * random()) * 2) / frequency ** 0.6,
    phase: random() * 2 * Math.PI,
  }));
  const steps = 44;
  const points = Array.from({ length: steps }, (_, index): Point => {
    const angle = (index / steps) * 2 * Math.PI;
    const radius = waves.reduce(
      (sum, { frequency, height, phase }) => sum + height * Math.sin(frequency * angle + phase),
      1,
    );
    return [radius * Math.cos(angle), radius * Math.sin(angle) * scaleY];
  });
  const getRange = (values: number[]) => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    return { middle: (min + max) / 2, length: max - min };
  };
  const xRange = getRange(points.map(([x]) => x));
  const yRange = getRange(points.map(([, y]) => y));
  const scale = size / Math.max(xRange.length, yRange.length);
  const outline = points.map(([x, y]): Point => [
    (x - xRange.middle) * scale,
    (y - yRange.middle) * scale,
  ]);
  const curves = outline.map((point, index) =>
    toCurve(point, getMiddle(point, outline[(index + 1) % steps])),
  );
  return `M${getMiddle(outline[steps - 1], outline[0])
    .map(format)
    .join(" ")}${curves.join("")}Z`;
}

/** 對數螺線的旋臂 */
function toSpiral(start: number, inner: number, outer: number, turns: number): string {
  const steps = 16;
  const points = Array.from({ length: steps + 1 }, (_, index): Point => {
    const share = index / steps;
    const radius = inner * (outer / inner) ** share;
    const angle = start + share * turns * 2 * Math.PI;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
  const [first, ...rest] = points;
  const curves = rest.slice(0, -1).map((point, index) => {
    const next = rest[index + 1];
    // 最後一段停在末端
    return toCurve(point, index === steps - 2 ? next : getMiddle(point, next));
  });
  return `M${first.map(format).join(" ")}${curves.join("")}`;
}

// 站著的人的右半邊：脖子、肩膀、手臂、手、腰、腿與腳
const HALF_BODY =
  "M-.001 -.9H.024L.027 -.845C.045 -.825 .1 -.822 .112 -.795C.124 -.765 .121 -.7 .125 -.64C.13 -.58 .134 -.53 .132 -.48C.132 -.455 .124 -.435 .114 -.44C.104 -.45 .108 -.49 .106 -.53C.102 -.59 .093 -.64 .083 -.7C.075 -.66 .07 -.625 .073 -.585C.084 -.535 .087 -.49 .084 -.43C.08 -.36 .074 -.31 .07 -.27C.072 -.21 .066 -.12 .056 -.055C.058 -.035 .078 -.018 .078 0H.018C.02 -.05 .02 -.1 .017 -.17C.013 -.24 .016 -.28 .014 -.33C.012 -.39 .008 -.43 .004 -.46H-.001Z";

// 台北 101：底座、八節往上變寬的樓層、頂部與塔尖
const TAIPEI_101 = (() => {
  const sections = Array.from({ length: 8 }, (_, index) => {
    const bottom = -(0.22 + index * 0.066);
    return `M-.043 ${format(bottom)}L-.054 ${format(bottom - 0.062)}H.054L.043 ${format(bottom)}Z`;
  });
  return `M-.064 0L-.045 -.216H.045L.064 0Z${sections.join("")}M-.032 -.75V-.8H-.024V-.86H-.008L-.003 -1H.003L.008 -.86H.024V-.8H.032V-.75Z`;
})();

// 各行星軌道的半長軸，海王星是 0.5
const ORBITS = [0.387, 0.723, 1, 1.524, 5.203, 9.583, 19.19].map((au) => (au / 30.069) * 0.5);
const PLANETS = toDots(
  [...ORBITS.slice(4), 0.5].map((radius, index) => {
    const angle = 2.2 + index * 1.7;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  }),
);

const ARMS = [0, 1, 2, 3].map((arm) => toSpiral((arm / 4) * 2 * Math.PI, 0.1, 0.44, 0.62)).join("");

// 本超星系團：中央是室女座星系團，周圍是壓扁的星系群
const SUPERCLUSTER = scatter(150, 11, (random) => {
  const angle = random() * 2 * Math.PI;
  const radius = 0.48 * random() ** 0.8;
  return [radius * Math.cos(angle), 0.5 * radius * Math.sin(angle)];
});

/** 接近常態分布，大多落在 -1 到 1 的中央 */
function getSpread(random: () => number): number {
  return ((random() + random() + random()) / 3) * 2 - 1;
}

function getWallCenter(x: number): number {
  return 0.04 * Math.sin((x + 0.5) * 7) + 0.02 * Math.sin((x + 0.5) * 17);
}

// 沿著長牆分布的星系：一部分均勻散布，其餘聚集成大小不一的星系團
const WALL = [
  ...scatter(130, 23, (random) => {
    const x = random() - 0.5;
    return [x, getWallCenter(x) + getSpread(random) * 0.1];
  }),
  ...scatter(16, 71, (random) => [random() * 0.92 - 0.46, random()]).flatMap(([x, share], index) =>
    scatter(6 + Math.round(share * 16), 100 + index, (random) => [
      x + getSpread(random) * 0.035,
      getWallCenter(x) + (share - 0.5) * 0.07 + getSpread(random) * 0.035,
    ]),
  ),
];

// 宇宙網：每個節點連到最近的三個節點
const WEB = (() => {
  const nodes = scatterRing(190, 5, 0, 0.485);
  const lines = nodes.flatMap(([x, y], index) =>
    nodes
      .map((point, other) => ({ other, point, gap: Math.hypot(point[0] - x, point[1] - y) }))
      .filter(({ other }) => other !== index)
      .sort((a, b) => a.gap - b.gap)
      .slice(0, 3)
      .map(({ point }) => `M${format(x)} ${format(y)}L${format(point[0])} ${format(point[1])}`),
  );
  return { nodes: toDots(nodes), lines: lines.join("") };
})();

export const SHAPES: Record<ScaleObjectId, ReactNode> = {
  human: (
    <g className={`fill-foreground ${SILHOUETTE}`}>
      <ellipse cy="-.932" rx=".05" ry=".068" />
      {[1, -1].map((side) => (
        <path key={side} d={HALF_BODY} transform={`scale(${side} 1)`} />
      ))}
    </g>
  ),
  "blue-whale": (
    <>
      <path
        d="M-.5 -.085C-.49 -.14 -.4 -.17 -.25 -.17C-.05 -.17 .1 -.145 .2 -.12L.235 -.137L.245 -.108C.32 -.088 .38 -.08 .425 -.08C.44 -.11 .47 -.14 .5 -.145C.498 -.11 .487 -.085 .465 -.068C.48 -.05 .49 -.035 .49 -.02C.46 -.02 .44 -.035 .425 -.052C.33 -.045 .25 -.03 .16 -.015C.03 .003 -.2 .003 -.33 -.012C-.45 -.03 -.505 -.055 -.5 -.085Z"
        className={`fill-[oklch(0.55_0.06_240)] ${SILHOUETTE}`}
      />
      <path
        d="M-.485 -.07C-.4 -.05 -.25 -.045 -.13 -.055M-.47 -.05C-.38 -.03 -.25 -.026 -.13 -.036M-.42 -.031C-.35 -.016 -.25 -.012 -.15 -.018"
        className={`${HAIRLINE} stroke-sky/70 ${DAYLIGHT}`}
      />
      <path
        d="M-.19 -.06C-.16 -.03 -.1 -.012 -.04 -.01C-.06 -.035 -.1 -.06 -.15 -.07Z"
        className={`fill-[oklch(0.45_0.06_240)] ${SILHOUETTE}`}
      />
      <circle cx="-.395" cy="-.083" r=".006" className={`fill-sky ${DAYLIGHT}`} />
    </>
  ),
  "taipei-101": <path d={TAIPEI_101} className={`fill-[oklch(0.6_0.07_185)] ${SILHOUETTE}`} />,
  everest: (
    <>
      <path
        d="M-.65 0L-.45 -.3L-.38 -.27L-.2 -.66L-.13 -.63L0 -1L.1 -.8L.17 -.82L.33 -.52L.4 -.55L.65 0Z"
        className={`fill-[oklch(0.56_0.04_260)] ${SILHOUETTE}`}
      />
      <path
        d="M-.2 -.66L-.13 -.63L0 -1L.1 -.8L.17 -.82L.27 -.633L.2 -.68L.13 -.58L.07 -.7L.01 -.55L-.05 -.68L-.1 -.52L-.16 -.6L-.24 -.592Z"
        className="fill-[oklch(0.93_0.01_250)] not-print:group-has-[canvas]/space:fill-[oklch(0.56_0.1_35)]"
      />
      <path
        d="M0 -1L-.02 -.7L.05 -.45L0 -.2L.06 0H.65L.4 -.55L.33 -.52L.17 -.82L.1 -.8Z"
        className="fill-black/15"
      />
    </>
  ),
  "neutron-star": (
    <g transform="translate(0 -.5)">
      <circle r=".5" className="fill-[oklch(0.8_0.07_230)]" />
      <circle r=".45" className={`${HAIRLINE} stroke-[oklch(0.5_0.1_250)]`} />
      <ellipse
        cx=".2"
        cy="-.26"
        rx=".08"
        ry=".05"
        transform="rotate(35 .2 -.26)"
        className="fill-[oklch(0.97_0.02_220)]"
      />
      <ellipse
        cx="-.17"
        cy=".29"
        rx=".08"
        ry=".04"
        transform="rotate(35 -.17 .29)"
        className="fill-[oklch(0.97_0.02_220)]"
      />
    </g>
  ),
  taiwan: (
    // 最西端在中央偏南，稍微左移，放大到只看得到邊緣時海岸才不會離前一個物體太遠
    <g transform="translate(-.018 0) scale(.001)">
      <path d={TAIWAN_PATH} className="fill-[oklch(0.62_0.09_150)]" />
      <path
        d="M170 -330L120 -190L60 -60L10 80L-30 230L-60 320"
        className={`${HAIRLINE} stroke-black/35`}
      />
    </g>
  ),
  moon: (
    <>
      <circle r=".5" className="fill-[oklch(0.8_0.015_90)]" />
      <g className="fill-[oklch(0.64_0.015_90)]">
        <ellipse cx="-.135" cy="-.23" rx=".15" ry=".13" />
        <ellipse cx="-.3" cy="-.06" rx=".12" ry=".2" transform="rotate(8 -.3 -.06)" />
        <circle cx=".12" cy="-.2" r=".1" />
        <ellipse cx=".19" cy="-.05" rx=".11" ry=".09" />
        <ellipse cx=".32" cy="-.15" rx=".055" ry=".07" />
        <ellipse cx=".3" cy=".08" rx=".07" ry=".1" transform="rotate(-20 .3 .08)" />
        <ellipse cx="-.12" cy=".15" rx=".12" ry=".09" />
      </g>
      <path
        d="M-.04 .37L-.1 .2M-.04 .37L.1 .24M-.04 .37L-.2 .4"
        className={`${HAIRLINE} stroke-white/60`}
      />
      <circle cx="-.04" cy=".37" r=".022" className="fill-white" />
    </>
  ),
  earth: (
    <>
      <circle r=".5" className="fill-[oklch(0.58_0.11_245)]" />
      <path d={EARTH_LAND_PATH} transform="scale(.001)" className="fill-[oklch(0.74_0.09_140)]" />
    </>
  ),
  jupiter: <JupiterDisc />,
  sun: (
    <>
      <circle r=".5" className="fill-[oklch(0.82_0.15_85)]" />
      <g className="fill-[oklch(0.6_0.14_60)]">
        <ellipse cx="-.2" cy="-.13" rx=".022" ry=".014" />
        <circle cx="-.15" cy="-.12" r=".008" />
        <ellipse cx=".17" cy=".12" rx=".016" ry=".012" />
        <circle cx=".205" cy=".13" r=".006" />
      </g>
    </>
  ),
  arcturus: (
    <>
      <circle r=".5" className="fill-[oklch(0.72_0.15_55)]" />
      <circle r=".41" className="fill-[oklch(0.77_0.15_62)]" />
    </>
  ),
  betelgeuse: (
    <>
      <path d={toCloud(6, 1, 0.012)} className="fill-[oklch(0.6_0.18_33)]" />
      <g className="fill-[oklch(0.68_0.18_44)]">
        <path d={toCloud(21, 0.42)} transform="translate(-.17 -.17)" />
        <path d={toCloud(8, 0.27)} transform="translate(.22 -.2)" />
        <path d={toCloud(12, 0.4)} transform="translate(.15 .17)" />
        <path d={toCloud(15, 0.22)} transform="translate(-.24 .22)" />
      </g>
    </>
  ),
  "neptune-orbit": (
    <>
      <circle
        r=".5"
        className="fill-foreground/5 stroke-[oklch(0.6_0.13_255)] [vector-effect:non-scaling-stroke]"
        strokeWidth="1.5"
      />
      {ORBITS.map((radius) => (
        <circle key={radius} r={radius} className={`${HAIRLINE} stroke-constellation`} />
      ))}
      <path d={PLANETS} strokeWidth="7" className={`${DOTS} stroke-foreground`} />
      <path d="M0 0h0" strokeWidth="6" className={`${DOTS} stroke-[oklch(0.82_0.15_85)]`} />
    </>
  ),
  "black-hole": (
    <>
      <circle r=".5" className="fill-black" />
      <circle r=".5" strokeWidth="3" className={`${HAIRLINE} stroke-planet`} />
    </>
  ),
  "dark-cloud": (
    <>
      <path d={toCloud(52, 1, 0.1, 0.8)} className="fill-[oklch(0.6_0.09_48)]" />
      <path d={toCloud(52, 0.9, 0.1, 0.8)} className="fill-[oklch(0.4_0.06_45)]" />
      <path d={toCloud(52, 0.78, 0.1, 0.8)} className="fill-[oklch(0.22_0.03_45)]" />
    </>
  ),
  "oort-cloud": (
    <>
      <circle r=".5" className="fill-constellation/10" />
      <path
        d={toDots(scatterRing(320, 7, 0.16, 0.5, 0.4))}
        strokeWidth="2"
        className={`${DOTS} stroke-constellation`}
      />
      <path
        d={toDots(scatterRing(60, 9, 0.2, 0.5, 0.4))}
        strokeWidth="3"
        className={`${DOTS} stroke-foreground/70`}
      />
      <path d="M0 0h0" strokeWidth="5" className={`${DOTS} stroke-primary`} />
    </>
  ),
  "orion-nebula": (
    <>
      <path d={toCloud(3, 1, 0.13)} className="fill-[oklch(0.6_0.13_345)]/35" />
      <path
        d={toCloud(9, 0.74, 0.13)}
        transform="translate(.04 .02)"
        className="fill-[oklch(0.62_0.14_350)]/50"
      />
      <path
        d={toCloud(14, 0.48, 0.12)}
        transform="translate(.03 -.01)"
        className="fill-[oklch(0.7_0.14_10)]/70"
      />
      <path
        d={toCloud(27, 0.24, 0.1)}
        transform="translate(.02 .01)"
        className="fill-[oklch(0.9_0.06_50)]"
      />
      <path
        d={toDots(scatterRing(46, 13, 0.02, 0.44, 0.7))}
        strokeWidth="2"
        className={`${DOTS} stroke-star`}
      />
    </>
  ),
  "hercules-cluster": (
    <>
      <circle r=".5" className="fill-moon/6" />
      <path
        d={toDots(scatterRing(420, 17, 0, 0.5, 1))}
        strokeWidth="2"
        className={`${DOTS} stroke-foreground/70`}
      />
      <path
        d={toDots(scatterRing(130, 19, 0, 0.3, 1.1))}
        strokeWidth="3.5"
        className={`${DOTS} stroke-moon`}
      />
    </>
  ),
  "tarantula-nebula": (
    <>
      <path d={toCloud(244, 1, 0.12)} className="fill-[oklch(0.6_0.13_25)]/30" />
      <path d={toCloud(39, 0.6, 0.14)} className="fill-[oklch(0.62_0.14_28)]/45" />
      {/* 像蜘蛛腳的絲狀氣體 */}
      <path
        d="M0 0C.06 -.16 .2 -.22 .26 -.36M0 0C.16 -.1 .22 -.02 .42 -.1M0 0C.16 .02 .2 .16 .38 .2M0 0C.08 .16 .02 .24 .14 .4M0 0C-.04 .2 -.16 .2 -.18 .38M0 0C-.16 .1 -.22 .04 -.4 .14M0 0C-.18 -.02 -.2 -.14 -.4 -.14M0 0C-.1 -.14 -.06 -.24 -.2 -.36M0 0C-.02 -.16 .06 -.26 .04 -.42"
        strokeWidth=".012"
        className="fill-none stroke-[oklch(0.74_0.13_35)] [stroke-linecap:round]"
      />
      <path d={toCloud(24, 0.2, 0.12)} className="fill-[oklch(0.88_0.07_45)]" />
      <path
        d={toDots(scatterRing(60, 29, 0, 0.42, 1))}
        strokeWidth="2"
        className={`${DOTS} stroke-star`}
      />
    </>
  ),
  "large-magellanic-cloud": (
    <>
      <path d={toCloud(8, 1, 0.05, 0.88)} className="fill-foreground/8" />
      <g transform="rotate(-24)">
        <path d={toCloud(44, 0.7, 0.1, 0.62)} className="fill-foreground/10" />
        <path d={toCloud(47, 0.56, 0.08, 0.26)} className="fill-[oklch(0.8_0.09_85)]/45" />
        <path d={toCloud(50, 0.4, 0.08, 0.2)} className={GALAXY_CORE} />
        <path
          d={toDots(scatterRing(230, 31, 0, 0.46, 0.8).map(([x, y]) => [x, y * 0.8]))}
          strokeWidth="2"
          className={`${DOTS} stroke-foreground/60`}
        />
        {/* 蜘蛛星雲 */}
        <circle cx=".2" cy="-.17" r=".016" className="fill-planet" />
      </g>
    </>
  ),
  "milky-way": (
    <>
      <circle r=".5" className="fill-foreground/8" />
      <path
        d={ARMS}
        strokeWidth=".08"
        className="fill-none stroke-constellation/35 [stroke-linecap:round] [stroke-linejoin:round]"
      />
      <path
        d={ARMS}
        strokeWidth=".025"
        className="fill-none stroke-constellation [stroke-linecap:round] [stroke-linejoin:round]"
      />
      <path
        d={toDots(scatterRing(220, 37, 0.08, 0.49, 0.7))}
        strokeWidth="1.8"
        className={`${DOTS} stroke-foreground/70`}
      />
      <ellipse rx=".13" ry=".05" transform="rotate(-28)" className={GALAXY_CORE} />
      {/* 太陽系的位置，離中心約 2 萬 6 千光年 */}
      <path d="M.05 .255h0" strokeWidth="7" className={`${DOTS} stroke-primary`} />
    </>
  ),
  "hercules-a": (
    <>
      <path
        d="M-.3 0H.3"
        strokeWidth=".02"
        className="[stroke-linecap:round] stroke-[oklch(0.66_0.15_350)]"
      />
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path
            d={toCloud(7, 0.33, 0.07, 0.95)}
            transform="translate(-.335 0)"
            className="fill-[oklch(0.64_0.15_350)]/40"
          />
          <path
            d="M-.24 -.07Q-.3 0 -.24 .07M-.31 -.09Q-.38 0 -.31 .09M-.38 -.08Q-.44 0 -.38 .08"
            className={`${HAIRLINE} stroke-[oklch(0.62_0.17_350)]`}
            strokeWidth="1.5"
          />
        </g>
      ))}
      <ellipse rx=".035" ry=".028" className="fill-moon" />
    </>
  ),
  "local-group": (
    <>
      <circle r=".5" className="fill-foreground/5" />
      <circle r=".5" strokeDasharray="4 5" className={`${HAIRLINE} stroke-constellation`} />
      <path
        d={toDots([
          ...scatterRing(16, 41, 0.03, 0.12, 0.8).map(([x, y]): Point => [x - 0.11, y + 0.06]),
          ...scatterRing(16, 43, 0.04, 0.13, 0.8).map(([x, y]): Point => [x + 0.11, y - 0.07]),
          ...scatterRing(14, 47, 0.2, 0.46),
        ])}
        strokeWidth="3"
        className={`${DOTS} stroke-foreground/70`}
      />
      {/* 銀河系與仙女座星系，大小與距離也依比例 */}
      <ellipse cx="-.11" cy=".06" rx=".005" ry=".003" className="fill-primary" />
      <ellipse
        cx=".11"
        cy="-.07"
        rx=".0076"
        ry=".003"
        transform="rotate(35 .11 -.07)"
        className="fill-moon"
      />
    </>
  ),
  "local-supercluster": (
    <>
      <path d={toCloud(10, 1, 0.05, 0.5)} className="fill-foreground/5" />
      <path d={toDots(SUPERCLUSTER)} strokeWidth="2.5" className={`${DOTS} stroke-foreground/60`} />
      <path
        d={toDots(scatterRing(60, 53, 0, 0.07, 1))}
        strokeWidth="3.5"
        className={`${DOTS} stroke-moon`}
      />
      {/* 本星系群的位置 */}
      <path d="M-.42 .04h0" strokeWidth="7" className={`${DOTS} stroke-primary`} />
    </>
  ),
  "sloan-great-wall": (
    <>
      <path d={toCloud(3, 1, 0.08, 0.24)} className="fill-foreground/5" />
      <path d={toDots(WALL)} strokeWidth="2.5" className={`${DOTS} stroke-foreground/60`} />
      <path
        d={toDots(WALL.filter((_, index) => index % 5 === 0))}
        strokeWidth="4"
        className={`${DOTS} stroke-moon`}
      />
    </>
  ),
  "observable-universe": (
    <>
      <circle
        r=".5"
        strokeWidth="1.5"
        className="fill-constellation/12 stroke-foreground [vector-effect:non-scaling-stroke]"
      />
      <path d={WEB.lines} className={`${HAIRLINE} stroke-constellation/70`} />
      <path d={WEB.nodes} strokeWidth="2.5" className={`${DOTS} stroke-foreground/80`} />
      <path d="M0 0h0" strokeWidth="7" className={`${DOTS} stroke-primary`} />
    </>
  ),
};
