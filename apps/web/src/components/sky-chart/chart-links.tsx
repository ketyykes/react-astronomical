import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";

import { TURN_STYLE, UPRIGHT_STYLE } from "./chart-turn";
import { getLinkBoxes } from "./link-boxes";
import type { Box, PlacedLabel } from "./place-labels";
import { getTurningLinkBoxes } from "./turning-labels";

/** 圖說的 id，略過星圖上的連結時移到這裡；每頁只有一張星圖 */
export const CHART_CAPTION_ID = "sky-chart-caption";

// 星圖 viewBox 的範圍
const VIEW: Box = { left: -115, right: 115, top: -115, bottom: 115 };

// 範圍換算成相對於外框的百分比，寬度改變時跟著縮放
function getInsetStyle(inner: Box, outer: Box) {
  const width = outer.right - outer.left;
  const height = outer.bottom - outer.top;
  const toPercent = (ratio: number) => `${ratio * 100}%`;
  return {
    left: toPercent((inner.left - outer.left) / width),
    right: toPercent((outer.right - inner.right) / width),
    top: toPercent((inner.top - outer.top) / height),
    bottom: toPercent((outer.bottom - inner.bottom) / height),
  };
}

/**
 * 疊在星圖上、對齊星座名稱的透明連結。星圖是一張有名稱的圖（role="img"），裡面的內容輔助科技讀不到，
 * 因此連結放在圖外；第一個連結可以略過整組，鍵盤使用者不必逐一經過。
 * labels 與圖上的名稱相同，外層需與星圖同寬並設為 relative；星圖會轉動時加上 isTurning，連結跟著轉
 */
export function ChartLinks({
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
  const getCityPath = useCityPath();
  const constellations = labels.filter(({ kind }) => kind === "constellation");
  if (constellations.length === 0) {
    return null;
  }
  const getBoxes = isTurning ? getTurningLinkBoxes : getLinkBoxes;
  const links = getBoxes(constellations, fontSize).map(
    ({ label: { id, text: name }, text, box }) => (
      <Link
        key={id}
        to={getCityPath(`/constellations/${id}`)}
        style={{ ...getInsetStyle(box, VIEW), ...(isTurning && UPRIGHT_STYLE) }}
        className="group absolute outline-ring focus-visible:z-10 focus-visible:outline-2"
      >
        <span className="sr-only">{name}</span>
        <span
          aria-hidden
          style={getInsetStyle(text, box)}
          className="absolute border-b border-transparent group-hover:border-foreground group-focus-visible:border-foreground"
        />
      </Link>
    ),
  );

  return (
    <nav
      aria-label={t("chartLinks.label")}
      className={cn(className, isInWell && "dark group-data-playing/well:invisible")}
    >
      <a
        href={`#${CHART_CAPTION_ID}`}
        className="sr-only bg-primary text-sm text-primary-foreground focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:z-10 focus:px-4 focus:py-2 focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        {t("chartLinks.skip")}
      </a>
      {isTurning ? (
        <div style={TURN_STYLE} className="absolute inset-0">
          {links}
        </div>
      ) : (
        links
      )}
    </nav>
  );
}
