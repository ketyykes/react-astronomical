import { cn } from "@react-astronomical/ui/lib/utils";
import { useId } from "react";

/** 月海的大致位置（北方朝上），用來辨識月面 */
function LunarMaria() {
  const blurId = useId();

  return (
    <g
      className="fill-foreground opacity-22 dark:fill-sky dark:opacity-24"
      filter={`url(#${blurId})`}
    >
      <filter id={blurId}>
        <feGaussianBlur stdDeviation="0.045" />
      </filter>
      <ellipse cx="-0.27" cy="-0.46" rx="0.31" ry="0.27" />
      <ellipse cx="-0.6" cy="-0.12" rx="0.25" ry="0.42" transform="rotate(8 -0.6 -0.12)" />
      <ellipse cx="-0.22" cy="0.05" rx="0.3" ry="0.16" />
      <ellipse cx="-0.24" cy="0.36" rx="0.24" ry="0.17" />
      <ellipse cx="-0.6" cy="0.42" rx="0.12" ry="0.11" />
      <ellipse cx="0.25" cy="-0.42" rx="0.19" ry="0.18" />
      <ellipse cx="0.43" cy="-0.13" rx="0.24" ry="0.19" />
      <ellipse cx="0.67" cy="0.1" rx="0.13" ry="0.2" transform="rotate(-18 0.67 0.1)" />
      <ellipse cx="0.48" cy="0.25" rx="0.1" ry="0.1" />
      <ellipse cx="0.77" cy="-0.29" rx="0.08" ry="0.11" />
    </g>
  );
}

/**
 * 依月球與太陽的黃經差畫出的月面，北方朝上，盈月亮在右側。
 * phaseAngle 為 0 至 360 度，0 新月、180 滿月；flipped 用於南半球。
 * detailed 會畫出月海，適合大圖；小圖只看得出明暗。
 * 有 title 時是有名稱的圖片，否則視為裝飾；大小由 className 決定。
 */
export function MoonDisc({
  phaseAngle,
  flipped = false,
  detailed = false,
  title,
  className,
}: {
  phaseAngle: number;
  flipped?: boolean;
  detailed?: boolean;
  title?: string;
  className?: string;
}) {
  // 明暗界線是半個橢圓，橫半徑為 |cos(相位角)|；超過半圓時往暗側凸出
  const cosine = Math.cos((phaseAngle * Math.PI) / 180);
  const terminator = `A${Math.abs(cosine).toFixed(3)} 1 0 0 ${cosine > 0 ? 0 : 1} 0 -1`;

  return (
    <svg
      viewBox="-1.02 -1.02 2.04 2.04"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={cn("shrink-0", className)}
    >
      {title && <title>{title}</title>}
      <g transform={flipped ? "rotate(180)" : undefined}>
        {/* 暗面比夜空略亮，表現地球反照的微光 */}
        <circle
          r="1"
          className="fill-[color-mix(in_oklab,var(--foreground)_78%,var(--sky))] dark:fill-[color-mix(in_oklab,var(--moon)_17%,var(--sky))]"
        />
        {/* 亮色主題的月亮色偏深，大面積時改用淺色 */}
        <path
          data-testid="moon-lit"
          d={`M0-1A1 1 0 0 1 0 1${terminator}`}
          transform={phaseAngle > 180 ? "scale(-1 1)" : undefined}
          className="fill-[oklch(0.91_0.06_95)] dark:fill-moon"
        />
        {detailed && <LunarMaria />}
      </g>
      {/* 亮色主題的亮面接近底色，以外框界定月面 */}
      <circle
        r="1"
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-[color-mix(in_oklab,var(--foreground)_78%,var(--sky))] dark:stroke-moon/50"
      />
    </svg>
  );
}
