import type { ChartPoint, SkyChart } from "@/lib/astronomy/sky-chart.server";

// 各級恆星的直徑，順序與 stars 相同（由亮到暗）；最後一級只有星座頁的星圖用到
const STAR_DIAMETERS = [3.4, 2.5, 1.7, 1.15, 0.75, 0.5];
// 前四級亮於 4 等，肉眼容易看到
const VISIBLE_GROUPS = 4;

export function ChartStars({ stars }: { stars: SkyChart["stars"] }) {
  return (
    <g className="fill-none stroke-star" strokeLinecap="round">
      {stars.map(({ magnitude, path }, index) => (
        <path key={magnitude} d={path} strokeWidth={STAR_DIAMETERS[index]} />
      ))}
    </g>
  );
}

/** 亮於 4 等的恆星位置，標籤要盡量避開；路徑格式為 `M x y h0` */
export function getVisibleStars(stars: SkyChart["stars"]): ChartPoint[] {
  return stars
    .slice(0, VISIBLE_GROUPS)
    .flatMap(({ path }) => [...path.matchAll(/M(\S+) (\S+)h0/g)])
    .map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
}
