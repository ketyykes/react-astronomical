import { useTranslation } from "react-i18next";

import { PLANET_DISCS } from "@/components/planet-glyph";
import { PlacedTexts } from "@/components/sky-chart/chart-labels";
import { type ChartLabel, placeLabels } from "@/components/sky-chart/place-labels";

import { JUPITER_FIELD_RADII } from "../jupiter-field";
import type { Figure, MoonPoint } from "../planet-details.server";
import { STATIC_BODY } from "../static-body";

export const JUPITER_RADIUS = 100 / JUPITER_FIELD_RADII;
// 極半徑和赤道半徑的比
const POLAR_RATIO = 0.935;

/** 木星與看得到的大衛星，位置與木星的大小照比例 */
export function JupiterDrawing({ figure, moons }: { figure: Figure; moons: MoonPoint[] }) {
  const { t } = useTranslation(["planet-pages", "planets"]);
  const shown = moons.filter(({ state }) => state === "clear" || state === "transit");
  const labels: ChartLabel[] = [
    {
      id: "jupiter",
      x: 0,
      y: 0,
      text: t("planets:names.jupiter"),
      kind: "body",
      extraRadius: JUPITER_RADIUS - 1,
    },
    ...shown
      .filter(({ state }) => state === "clear")
      .map(({ id, x, y }) => ({
        id,
        x,
        y,
        text: t(`figure.moonNames.${id}`),
        kind: "body" as const,
      })),
  ];

  return (
    // 靠近看時只剩下木星
    <g className="effects:transition-opacity effects:duration-700 group-data-close/planet:opacity-0 print:opacity-100!">
      <g transform={`rotate(${figure.axisAngle})`} className={STATIC_BODY}>
        <ellipse
          rx={JUPITER_RADIUS}
          ry={JUPITER_RADIUS * POLAR_RATIO}
          className={PLANET_DISCS.jupiter.className}
        />
        <path
          d={`M${-JUPITER_RADIUS * 0.92} -1H${JUPITER_RADIUS * 0.92}M${-JUPITER_RADIUS * 0.92} 1H${JUPITER_RADIUS * 0.92}`}
          strokeWidth="0.6"
          className="stroke-[oklch(0.56_0.09_45)]"
        />
      </g>
      {shown.map(({ id, state, x, y }) => (
        <circle
          key={id}
          cx={x}
          cy={y}
          r={state === "transit" ? 0.7 : 1.3}
          className={state === "transit" ? "fill-sky" : "fill-star"}
        />
      ))}
      {/* 字級以圖的座標為單位，寬度不同時各用一組 */}
      <g fontSize="7.4" className="@min-[28rem]:hidden">
        <PlacedTexts labels={placeLabels(labels, [], 7.4)} fontSize={7.4} />
      </g>
      <g fontSize="5" className="hidden @min-[28rem]:block">
        <PlacedTexts labels={placeLabels(labels, [], 5)} fontSize={5} />
      </g>
    </g>
  );
}
