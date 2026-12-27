import { memo } from "react";

import type { SimulationMoment } from "../simulation-moment";

// 地球大氣讓本影的邊緣模糊，漸層的寬度以月球半徑為單位
const UMBRA_SOFTNESS = 0.12;

/** 月海的大致位置（北方朝上），用來辨識月面，不隨視角轉動 */
const LunarMaria = memo(function LunarMaria() {
  return (
    <g className="fill-sky" opacity="0.24" filter="url(#maria-blur)">
      <filter id="maria-blur">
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

/** 月食的畫面：月亮固定在中央，地球的影子從旁邊經過 */
export function LunarScene({
  moment,
  umbraRadius,
  penumbraRadius,
}: {
  moment: SimulationMoment;
  umbraRadius: number;
  penumbraRadius: number;
}) {
  const outerUmbra = umbraRadius + UMBRA_SOFTNESS;
  const shadowPosition = `translate(${moment.x} ${-moment.y})`;
  // 還有陽光照著時，本影相對顯得很暗；越接近全食，紅銅色越明顯
  const glow = Math.round(55 + 35 * moment.coverage ** 2);

  return (
    <>
      <defs>
        <clipPath id="moon-disc">
          {/* 比月面略大，邊緣才不會露出底下的亮色 */}
          <circle r="1.006" />
        </clipPath>
        <radialGradient id="penumbra">
          <stop offset={umbraRadius / penumbraRadius} stopColor="var(--sky)" stopOpacity="0.5" />
          <stop
            offset={(umbraRadius + 0.6) / penumbraRadius}
            stopColor="var(--sky)"
            stopOpacity="0.2"
          />
          <stop offset="1" stopColor="var(--sky)" stopOpacity="0" />
        </radialGradient>
        {/* 本影中心比邊緣暗 */}
        <radialGradient id="umbra">
          <stop
            offset="0"
            stopColor={`color-mix(in oklch, var(--umbra) ${glow - 25}%, black)`}
            stopOpacity="0.9"
          />
          <stop
            offset={(umbraRadius - UMBRA_SOFTNESS) / outerUmbra}
            stopColor={`color-mix(in oklch, var(--umbra) ${glow + 10}%, black)`}
            stopOpacity="0.86"
          />
          <stop
            offset="1"
            stopColor={`color-mix(in oklch, var(--umbra) ${glow + 10}%, black)`}
            stopOpacity="0"
          />
        </radialGradient>
      </defs>
      {/* 影子落在太空中，實際看不見，只畫出邊界 */}
      <g transform={shadowPosition} className="fill-none stroke-star" strokeWidth="1">
        <circle
          r={penumbraRadius}
          strokeOpacity="0.22"
          strokeDasharray="4 6"
          vectorEffect="non-scaling-stroke"
        />
        <circle
          data-testid="umbra"
          r={umbraRadius}
          strokeOpacity="0.4"
          className="fill-(--umbra)/12"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <circle r="1" className="fill-moon" />
      <LunarMaria />
      <g clipPath="url(#moon-disc)">
        <g transform={shadowPosition}>
          <circle r={penumbraRadius} fill="url(#penumbra)" />
          <circle r={outerUmbra} fill="url(#umbra)" />
        </g>
      </g>
    </>
  );
}
