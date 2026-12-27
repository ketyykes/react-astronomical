import { useTranslation } from "react-i18next";

import { SkyChartFigure } from "@/components/sky-chart/sky-chart";
import { useLocale } from "@/hooks/use-locale";
import type { IssPass } from "@/lib/astronomy/iss-passes.server";
import type { ChartTrack, SkyChart } from "@/lib/astronomy/sky-chart.server";
import type { Tonight } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";

/** 一次過境的路徑與最高點那一刻的星空 */
export function PassChart({
  pass,
  sky,
  moon,
  track,
  city,
}: {
  pass: IssPass;
  sky: SkyChart;
  moon: Tonight["moon"];
  track: ChartTrack;
  city: City;
}) {
  const { t } = useTranslation(["iss", "common", "cities"]);
  const { locale } = useLocale();
  const moment = {
    date: formatDate(sky.time, locale, city.timeZone),
    time: formatTime(sky.time, locale, city.timeZone),
  };

  return (
    <SkyChartFigure
      chart={sky}
      moon={moon}
      city={city}
      track={track}
      label={t("chart.label", {
        ...moment,
        city: t(`cities:${city.id}`),
        start: t(`common:directions.${getDirectionKey(pass.start.azimuth)}`),
        end: t(`common:directions.${getDirectionKey(pass.end.azimuth)}`),
      })}
      caption={t("chart.caption", moment)}
    />
  );
}
