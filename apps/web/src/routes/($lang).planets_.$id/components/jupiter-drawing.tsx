import { useTranslation } from "react-i18next";

import { PLANET_DISCS } from "@/components/planet-glyph";
import { PlacedTexts } from "@/components/sky-chart/chart-labels";
import { type ChartLabel, placeLabels } from "@/components/sky-chart/place-labels";

import { JUPITER_FIELD_RADII } from "../jupiter-field";
import type { Figure, MoonPoint } from "../planet-details.server";

const RADIUS = 100 / JUPITER_FIELD_RADII;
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
      extraRadius: RADIUS - 1,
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
    <>
      <g transform={`rotate(${figure.axisAngle})`}>
        <ellipse rx={RADIUS} ry={RADIUS * POLAR_RATIO} className={PLANET_DISCS.jupiter.className} />
        <path
          d={`M${-RADIUS * 0.92} -1H${RADIUS * 0.92}M${-RADIUS * 0.92} 1H${RADIUS * 0.92}`}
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
    </>
  );
}
