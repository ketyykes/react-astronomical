import { ArrowUp } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { EclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";

import type { SimulationMoment } from "../simulation-moment";
import { LunarScene } from "./lunar-scene";
import { SolarScene } from "./solar-scene";

// 畫面中央固定顯示 4 個天體半徑高（寬），天體直徑約占一半；較寬的部分也會畫出來
const HALF_VIEW = 1.9;
// 太陽與月亮的視半徑都約 0.26 度，用來把仰角換算成畫面上的距離
const BODY_RADIUS_DEGREES = 0.26;
// 遠大於畫面，讓地面填滿左右與下方
const GROUND_SIZE = 40;

/** 天空變暗的程度（0–1）；遮住大半時仍很亮，接近全食才急速變暗 */
function getDarkness(coverage: number): number {
  return 0.3 * coverage + 0.7 * coverage ** 16;
}

/** 抬頭看到的天空，兩種主題都用深色的天空色 */
export function SimulationStage({
  simulation,
  moment,
  label,
}: {
  simulation: EclipseSimulation;
  moment: SimulationMoment;
  label: string;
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
      className="dark relative aspect-square max-h-110 w-full overflow-hidden border text-foreground sm:aspect-auto sm:h-96 lg:h-110"
      style={{ backgroundColor: skyColor }}
    >
      <svg
        role="img"
        aria-label={label}
        viewBox={`${-HALF_VIEW} ${-HALF_VIEW} ${2 * HALF_VIEW} ${2 * HALF_VIEW}`}
        className="absolute inset-0 size-full"
      >
        {type === "solar" ? (
          <SolarScene moment={moment} coverRadius={coverRadius} moonColor={moonColor} />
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
      <p
        data-md-skip
        className="absolute top-3 left-3 flex items-center gap-1 text-sm sm:top-4 sm:left-4"
      >
        <ArrowUp aria-hidden className="size-4" />
        {t("detail.simulation.zenith")}
      </p>
      {altitude < 0 && (
        <p className="absolute inset-x-3 bottom-3 text-sm sm:inset-x-4 sm:bottom-4 sm:text-base">
          {t(`detail.simulation.below.${type}`)}
        </p>
      )}
    </div>
  );
}
