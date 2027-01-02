import { type StillSky, STILL_MAGNITUDES } from "@/lib/live-sky/still-sky";

// 各級星星的直徑，由亮到暗
const STAR_WIDTHS = [1.3, 0.9, 0.65, 0.45];

/** 靜態的恆星與星座連線；faintest 是看得到的最暗的星，level 是連線的深淺（0 至 1） */
export function StillStars({
  still: { stars, lines },
  faintest = 99,
  level = 1,
}: {
  still: StillSky;
  faintest?: number;
  level?: number;
}) {
  return (
    <svg
      viewBox="-50 -50 100 100"
      aria-hidden
      className="absolute inset-0 size-full overflow-visible"
    >
      <path
        d={lines}
        className="fill-none stroke-foreground/25"
        strokeWidth=".22"
        opacity={level}
      />
      <g className="fill-none stroke-foreground" strokeLinecap="round">
        {stars.map((path, index) => (
          <path
            key={STAR_WIDTHS[index]}
            d={path}
            strokeWidth={STAR_WIDTHS[index]}
            opacity={
              Math.round(Math.min(1, Math.max(0, faintest - STILL_MAGNITUDES[index])) * 100) / 100
            }
          />
        ))}
      </g>
    </svg>
  );
}
