import { useTranslation } from "react-i18next";

import { ChartLabels } from "@/components/sky-chart/chart-labels";
import { CHART_CAPTION_ID, ChartLinks } from "@/components/sky-chart/chart-links";
import { ChartStars, getVisibleStars } from "@/components/sky-chart/chart-stars";
import { type ChartLabel, placeLabels } from "@/components/sky-chart/place-labels";

import type { ConstellationDetails } from "../constellation-details.server";

/** 以星座為中心的放大星圖；文字等價內容是頁面上的亮星清單與附近的星座 */
export function ConstellationChart({ details }: { details: ConstellationDetails }) {
  const { t } = useTranslation("constellations");
  const { chart, stars } = details;
  const name = t(`names.${details.id}`);

  // 依重要性排列，位置不夠時後面的會被省略；brightStars 與 stars 的順序相同
  const labels: ChartLabel[] = [
    ...chart.brightStars.map((point, index) => ({
      ...point,
      kind: "member" as const,
      text: stars[index].chartName,
    })),
    ...chart.neighborLabels.map((label) => ({
      ...label,
      kind: "constellation" as const,
      text: t(`names.${label.id}`),
    })),
  ];
  const visibleStars = getVisibleStars(chart.stars);
  const getPlacedLabels = (fontSize: number) => ({
    labels: placeLabels(labels, visibleStars, fontSize),
    fontSize,
  });
  const narrow = getPlacedLabels(7.4);
  const wide = getPlacedLabels(4.5);

  return (
    <figure className="@container mx-auto w-full max-w-160">
      <div className="relative">
        <svg
          viewBox="-115 -115 230 230"
          role="img"
          aria-label={t("detail.chart.label", { name })}
          className="block w-full"
        >
          <circle r="100" className="fill-sky" />
          <g className="fill-none stroke-constellation">
            <path
              d={chart.neighborLines}
              vectorEffect="non-scaling-stroke"
              className="opacity-45"
            />
            <path
              d={chart.boundary}
              strokeDasharray="3 4"
              vectorEffect="non-scaling-stroke"
              className="opacity-80"
            />
            <path
              d={chart.lines}
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
          <ChartStars stars={chart.stars} />
          <circle
            r="100"
            vectorEffect="non-scaling-stroke"
            className="fill-none stroke-foreground"
          />
          {/* 字級以星圖座標為單位，寬度不同時各用一組，確保文字夠大且不重疊 */}
          <ChartLabels {...narrow} className="@min-[32.5rem]:hidden" />
          <ChartLabels {...wide} className="hidden @min-[32.5rem]:block" />
        </svg>
        <ChartLinks {...narrow} className="@min-[32.5rem]:hidden" />
        <ChartLinks {...wide} className="hidden @min-[32.5rem]:block" />
      </div>
      <figcaption
        id={CHART_CAPTION_ID}
        tabIndex={-1}
        className="mt-3 outline-none text-center text-sm text-balance text-muted-foreground"
      >
        {t("detail.chart.caption", { name, degrees: Math.round(chart.radiusDegrees * 2) })}
      </figcaption>
    </figure>
  );
}
