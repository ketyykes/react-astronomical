import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { getUprightStyle } from "./chart-turn";
import type { PlacedLabel } from "./place-labels";

const CARDINALS = [
  { id: "n", x: 0, y: -1 },
  { id: "e", x: -1, y: 0 },
  { id: "s", x: 0, y: 1 },
  { id: "w", x: 1, y: 0 },
] as const;
const CARDINAL_RADIUS = 109.5;
// 首頁的井口把方位刻在井緣的石頭上，石頭從 100 到 111.5
const RIM_RADIUS = 105.8;

/** 井口裡的標示固定使用深色主題，快轉時淡出 */
export const WELL_GROUP_STYLE =
  "dark effects:transition-opacity effects:duration-500 group-data-playing/well:opacity-0 print:opacity-100!";

/** 圖外的四個方位與已經排好位置的名稱；字級以星圖座標為單位。星圖會轉動時加上 isTurning，文字保持正立 */
export function ChartLabels({
  labels,
  fontSize,
  className,
  isInWell = false,
  isTurning = false,
}: {
  labels: PlacedLabel[];
  fontSize: number;
  className: string;
  isInWell?: boolean;
  isTurning?: boolean;
}) {
  const { t } = useTranslation("sky");
  const radius = isInWell ? RIM_RADIUS : CARDINAL_RADIUS;

  return (
    <g fontSize={fontSize} className={className}>
      {CARDINALS.map(({ id, ...direction }) => {
        const x = direction.x * radius;
        const y = direction.y * radius;
        return (
          <text
            key={id}
            x={x}
            y={y}
            dy="0.36em"
            textAnchor="middle"
            style={isTurning ? getUprightStyle({ x, y }) : undefined}
            className={cn("fill-foreground", isInWell && "font-bold")}
          >
            {t(`directions.${id}`)}
          </text>
        );
      })}
      {isInWell ? (
        <g className={WELL_GROUP_STYLE}>
          <PlacedTexts labels={labels} fontSize={fontSize} isTurning={isTurning} />
        </g>
      ) : (
        <PlacedTexts labels={labels} fontSize={fontSize} isTurning={isTurning} />
      )}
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
      className="stroke-sky [paint-order:stroke] in-data-well:[stroke-opacity:0.55]"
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
