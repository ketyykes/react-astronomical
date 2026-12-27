import { memo, useId } from "react";

/** 月海的大致位置（北方朝上），用來辨識月面；畫在半徑為 1 的月面上，顏色與透明度由 className 決定 */
export const LunarMaria = memo(function LunarMaria({ className }: { className: string }) {
  const blurId = useId();

  return (
    <g className={className} filter={`url(#${blurId})`}>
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
});
