import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";

import { type ChartLabel, placeLabels } from "./place-labels";

const CARDINALS = [
  { id: "n", x: 0, y: -109.5 },
  { id: "e", x: -109.5, y: 0 },
  { id: "s", x: 0, y: 109.5 },
  { id: "w", x: 109.5, y: 0 },
] as const;

/** 圖外的四個方位與圖上的名稱；字級以星圖座標為單位 */
export function ChartLabels({
  labels,
  stars,
  track,
  fontSize,
  className,
}: {
  labels: ChartLabel[];
  stars: ChartPoint[];
  track?: ChartPoint[];
  fontSize: number;
  className: string;
}) {
  const { t } = useTranslation("sky");

  return (
    <g fontSize={fontSize} className={className}>
      {CARDINALS.map(({ id, x, y }) => (
        <text key={id} x={x} y={y} dy="0.36em" textAnchor="middle" className="fill-foreground">
          {t(`directions.${id}`)}
        </text>
      ))}
      {/* 文字外圍描一圈底色，壓在連線上仍看得清楚 */}
      <g
        strokeWidth={fontSize / 4}
        strokeLinejoin="round"
        className="stroke-sky [paint-order:stroke]"
      >
        {placeLabels(labels, stars, fontSize, track).map(({ id, text, x, y, anchor, kind }) => (
          <text
            key={id}
            x={x}
            y={y}
            dy="0.36em"
            textAnchor={anchor}
            className={cn(
              "fill-foreground",
              (kind === "track" || kind === "body") && "font-bold",
              kind === "constellation" && "fill-muted-foreground",
            )}
          >
            {text}
          </text>
        ))}
      </g>
    </g>
  );
}
