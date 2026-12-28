import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";

import { estimateWidth, type PlacedLabel } from "./place-labels";

/** 圖說的 id，略過星圖上的連結時移到這裡；每頁只有一張星圖 */
export const CHART_CAPTION_ID = "sky-chart-caption";

// 星圖 viewBox 的邊長，原點在中央
const VIEW_SIZE = 230;

function toPercent(units: number): string {
  return `${(units / VIEW_SIZE) * 100}%`;
}

/**
 * 疊在星圖上、對齊星座名稱的透明連結。星圖是一張有名稱的圖（role="img"），裡面的內容輔助科技讀不到，
 * 因此連結放在圖外；第一個連結可以略過整組，鍵盤使用者不必逐一經過。
 * labels 與圖上的名稱相同，外層需與星圖同寬並設為 relative
 */
export function ChartLinks({
  labels,
  fontSize,
  className,
}: {
  labels: PlacedLabel[];
  fontSize: number;
  className: string;
}) {
  const { t } = useTranslation("sky");
  const getCityPath = useCityPath();
  const constellations = labels.filter(({ kind }) => kind === "constellation");
  if (constellations.length === 0) {
    return null;
  }

  return (
    <nav aria-label={t("chartLinks.label")} className={className}>
      <a
        href={`#${CHART_CAPTION_ID}`}
        className="sr-only bg-primary text-sm text-primary-foreground focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:z-10 focus:px-4 focus:py-2"
      >
        {t("chartLinks.skip")}
      </a>
      {constellations.map(({ id, text, x, y }) => (
        <Link
          key={id}
          to={getCityPath(`/constellations/${id}`)}
          style={{
            left: toPercent(x + VIEW_SIZE / 2),
            top: toPercent(y + VIEW_SIZE / 2),
            width: toPercent(estimateWidth(text, fontSize)),
            height: toPercent(fontSize * 1.2),
          }}
          // 文字很小，四周加寬到容易點的大小
          className="group absolute box-content min-h-3 -translate-1/2 px-1.5 py-1.5 outline-ring focus-visible:outline-2"
        >
          <span className="sr-only">{text}</span>
          <span
            aria-hidden
            className="block size-full border-b border-transparent group-hover:border-foreground group-focus-visible:border-foreground"
          />
        </Link>
      ))}
    </nav>
  );
}
