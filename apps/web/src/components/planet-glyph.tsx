import { cn } from "@react-astronomical/ui/lib/utils";

import type { PlanetId } from "@/lib/astronomy/planets.server";

// 半徑只表示大致的大小順序，顏色取自肉眼或望遠鏡看到的色調，亮色與暗色主題都看得清楚
export const PLANET_DISCS: Record<PlanetId, { radius: number; className: string }> = {
  mercury: { radius: 4, className: "fill-[oklch(0.62_0.02_80)]" },
  venus: { radius: 6.5, className: "fill-[oklch(0.8_0.09_90)]" },
  mars: { radius: 5, className: "fill-[oklch(0.62_0.16_38)]" },
  jupiter: { radius: 10, className: "fill-[oklch(0.74_0.08_65)]" },
  saturn: { radius: 6.5, className: "fill-[oklch(0.76_0.09_82)]" },
  uranus: { radius: 7.5, className: "fill-[oklch(0.74_0.07_205)]" },
  neptune: { radius: 7.5, className: "fill-[oklch(0.58_0.13_255)]" },
};

/** 行星的小圓盤，木星有雲帶、土星有環；純裝飾，名稱另以文字說明 */
export function PlanetGlyph({ id, className }: { id: PlanetId; className?: string }) {
  const disc = PLANET_DISCS[id];

  return (
    <svg viewBox="-12 -12 24 24" aria-hidden className={cn("shrink-0", className)}>
      <circle r={disc.radius} className={disc.className} />
      {id === "jupiter" && (
        <path
          d="M-9.4 -3H9.4M-9.4 3H9.4"
          strokeWidth="1.8"
          className="stroke-[oklch(0.56_0.09_45)]"
        />
      )}
      {id === "saturn" && (
        // 環的後半被本體擋住，只畫兩側與前半
        <path
          d="M-6.3 -1.7C-9.5 -1 -11.4 0 -11.2 0.9C-10.8 2.7 -5.5 3.4 0 3.2C5.5 3 11 1.7 11.2 0C11.3 -0.9 9.3 -1.6 6.3 -1.8"
          transform="rotate(-18)"
          strokeWidth="1.4"
          className="fill-none stroke-[oklch(0.6_0.08_75)]"
        />
      )}
    </svg>
  );
}
