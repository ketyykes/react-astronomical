import { Button } from "@react-astronomical/ui/components/button";
import { type ComponentProps, memo, useRef } from "react";
import { useTranslation } from "react-i18next";

import { CHART_TURN_VARIABLE } from "@/components/sky-chart/chart-turn";
import { SkyChartFigure } from "@/components/sky-chart/sky-chart";
import { useCompass } from "@/hooks/use-compass";
import { getDirectionKey } from "@/lib/direction";

// 面向的方位改變時只更新文字，不必重新排列星圖上的名稱
const Figure = memo(SkyChartFigure);

/** 可以跟著手機方向轉動的星圖，面向的方位在下方 */
export function TurningChart(
  props: Omit<ComponentProps<typeof SkyChartFigure>, "chartRef" | "isTurning">,
) {
  const { t } = useTranslation(["home", "common"]);
  const chartRef = useRef<HTMLDivElement>(null);
  // 每秒更新數十次，直接改 CSS 變數而不重新渲染；原圖南方在下，因此面向南方時不用轉
  const { isSupported, status, direction, start, stop } = useCompass((heading) => {
    chartRef.current?.style.setProperty(CHART_TURN_VARIABLE, `${heading - 180}deg`);
  });
  const isStarted = ["requesting", "waiting", "raised", "on"].includes(status);

  function getMessage(): string {
    if (status === "on" && direction !== null) {
      const key = getDirectionKey(direction);
      return t("compass.facing", { direction: t(`common:directions.${key}`) });
    }
    if (status === "raised") return t("compass.raised");
    if (isStarted) return t("compass.waiting");
    if (status === "denied") return t("compass.denied");
    if (status === "unavailable") return t("compass.unavailable");
    return "";
  }

  return (
    <div>
      <Figure {...props} chartRef={chartRef} isTurning={status === "on"} />
      {/* 觸控裝置先預留按鈕的高度，hydration 後出現時版面不會跳動 */}
      <div className="mx-auto mt-4 hidden max-w-prose text-center pointer-coarse:block noscript:hidden">
        <div className="min-h-11">
          {isSupported && (
            <Button
              variant="outline"
              onClick={isStarted ? stop : start}
              className="h-11 rounded-sm px-4 text-base"
            >
              {t(isStarted ? "compass.stop" : "compass.start")}
            </Button>
          )}
        </div>
        <p
          role="status"
          className={isStarted ? "mt-3 text-lg font-bold" : "text-pretty not-empty:mt-3"}
        >
          {getMessage()}
        </p>
        {isStarted && (
          <p className="mt-1 text-sm text-pretty text-muted-foreground">{t("compass.help")}</p>
        )}
      </div>
    </div>
  );
}
