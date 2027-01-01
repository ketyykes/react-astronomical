import { ArrowUp } from "lucide-react";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";

import type { EclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";

import { getDarkness, type SimulationMoment } from "../simulation-moment";
import { LunarScene } from "./lunar-scene";
import { SolarScene } from "./solar-scene";

// 畫面中央固定顯示 4 個天體半徑高（寬），天體直徑約占一半；較寬的部分也會畫出來
export const HALF_VIEW = 1.9;
// 太陽與月亮的視半徑都約 0.26 度，用來把仰角換算成畫面上的距離
const BODY_RADIUS_DEGREES = 0.26;
// 遠大於畫面，讓地面填滿左右與下方
const GROUND_SIZE = 40;

/** 抬頭看到的天空，滿版，兩種主題都用深色的天空色。即時的畫面放在 stageRef，出現後取代太陽與月亮 */
export function SimulationStage({
  simulation,
  moment,
  label,
  stageRef,
  isLive,
}: {
  simulation: EclipseSimulation;
  moment: SimulationMoment;
  label: string;
  stageRef: RefObject<HTMLDivElement | null>;
  isLive: boolean;
}) {
  const { t } = useTranslation("eclipses");
  const { type, coverRadius, penumbraRadius } = simulation;
  const { coverage, altitude } = moment;

  let skyColor = "var(--sky)";
  let moonColor = "var(--sky)";
  if (type === "solar") {
    const darkness = getDarkness(coverage);
    skyColor = `color-mix(in oklab, var(--sky) ${(darkness * 88).toFixed(1)}%, var(--daylight))`;
    moonColor = `color-mix(in oklab, var(--sky) ${(32 + darkness * 68).toFixed(1)}%, var(--daylight))`;
  }

  // 地平線在天體中心下方的距離
  const horizon = Math.max(altitude / BODY_RADIUS_DEGREES, -GROUND_SIZE / 2);

  return (
    <div
      data-wide
      data-live={isLive || undefined}
      className="dark group/stage relative h-[min(92vw,30rem)] text-foreground sm:h-120 lg:h-[clamp(26rem,58svh,36rem)]"
    >
      <div
        data-testid="sky"
        className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 overflow-hidden"
        style={{ backgroundColor: skyColor }}
      >
        <div ref={stageRef} className="absolute inset-0 print:hidden" />
        <svg
          role="img"
          aria-label={label}
          viewBox={`${-HALF_VIEW} ${-HALF_VIEW} ${2 * HALF_VIEW} ${2 * HALF_VIEW}`}
          className="absolute inset-0 size-full"
        >
          {type === "solar" ? (
            <SolarScene
              moment={moment}
              coverRadius={coverRadius}
              sunTilt={simulation.sun?.tilt ?? 0}
              moonColor={moonColor}
            />
          ) : (
            <LunarScene
              moment={moment}
              umbraRadius={coverRadius}
              penumbraRadius={penumbraRadius ?? coverRadius}
            />
          )}
          {horizon < HALF_VIEW && (
            <rect
              x={-GROUND_SIZE / 2}
              y={horizon}
              width={GROUND_SIZE}
              height={GROUND_SIZE}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className="fill-sky/85 stroke-constellation"
            />
          )}
        </svg>
      </div>
      <p data-md-skip className="absolute top-4 left-0 flex items-center gap-1 text-sm">
        <ArrowUp aria-hidden className="size-4" />
        {t("detail.simulation.zenith")}
      </p>
      {altitude < 0 && (
        <p className="absolute inset-x-0 bottom-4 text-sm sm:text-base">
          {t(`detail.simulation.below.${type}`)}
        </p>
      )}
    </div>
  );
}
