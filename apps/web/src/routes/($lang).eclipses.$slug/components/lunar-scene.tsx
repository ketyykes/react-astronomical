import { LunarMaria } from "@/components/lunar-maria";

import type { SimulationMoment } from "../simulation-moment";
import { LIVE_HIDDEN } from "./solar-scene";

// 地球大氣讓本影的邊緣模糊，漸層的寬度以月球半徑為單位
const UMBRA_SOFTNESS = 0.12;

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
      <g
        transform={shadowPosition}
        className="fill-none stroke-star/40 in-[.night]:stroke-star/75"
        strokeWidth="1"
      >
        <circle r={penumbraRadius} strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
        <circle
          data-testid="umbra"
          r={umbraRadius}
          className="fill-(--umbra)/12 group-data-live/stage:fill-none"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g className={LIVE_HIDDEN}>
        <circle r="1" className="fill-moon" />
        {/* 月海不隨視角轉動 */}
        <LunarMaria className="fill-sky opacity-24" />
        <g clipPath="url(#moon-disc)">
          <g transform={shadowPosition}>
            <circle r={penumbraRadius} fill="url(#penumbra)" />
            <circle r={outerUmbra} fill="url(#umbra)" />
          </g>
        </g>
      </g>
    </>
  );
}
