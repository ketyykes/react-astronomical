import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { getUprightStyle } from "./chart-turn";
import type { PlacedLabel } from "./place-labels";

const CARDINALS = [
  { id: "n", x: 0, y: -109.5 },
  { id: "e", x: -109.5, y: 0 },
  { id: "s", x: 0, y: 109.5 },
  { id: "w", x: 109.5, y: 0 },
] as const;

/** 圖外的四個方位與已經排好位置的名稱；字級以星圖座標為單位。星圖會轉動時加上 isTurning，文字保持正立 */
export function ChartLabels({
  labels,
  fontSize,
  className,
  isTurning = false,
}: {
  labels: PlacedLabel[];
  fontSize: number;
  className: string;
  isTurning?: boolean;
}) {
  const { t } = useTranslation("sky");

  return (
    <g fontSize={fontSize} className={className}>
      {CARDINALS.map(({ id, x, y }) => (
        <text
          key={id}
          x={x}
          y={y}
          dy="0.36em"
          textAnchor="middle"
          style={isTurning ? getUprightStyle({ x, y }) : undefined}
          className="fill-foreground"
        >
          {t(`directions.${id}`)}
        </text>
      ))}
      <PlacedTexts labels={labels} fontSize={fontSize} isTurning={isTurning} />
    </g>
  );
}

/** 已經排好位置的名稱；文字外圍描一圈底色，壓在連線上仍看得清楚 */
export function PlacedTexts({
  labels,
  fontSize,
  isTurning = false,
}: {
  labels: PlacedLabel[];
  fontSize: number;
  isTurning?: boolean;
}) {
  return (
    <g
      strokeWidth={fontSize / 4}
      strokeLinejoin="round"
      className="stroke-sky [paint-order:stroke]"
    >
      {labels.map(({ id, text, x, y, anchor, kind, pivot = { x, y } }) => (
        <text
          key={id}
          x={x}
          y={y}
          dy="0.36em"
          textAnchor={anchor}
          style={isTurning ? getUprightStyle(pivot) : undefined}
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
  );
}
