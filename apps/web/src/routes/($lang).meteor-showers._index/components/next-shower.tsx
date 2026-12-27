import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatFullDate } from "@/lib/eclipse-format";
import { formatTime } from "@/lib/format-time";

import type { UpcomingShower } from "../upcoming-showers.server";
import { formatWindow, getMoonKey } from "./format-window";

const HOUR = 3_600_000;

/** 開頭的答案：下一場流星雨與所選城市的觀賞條件，每句都可單獨引用 */
export function NextShower({ shower, city }: { shower: UpcomingShower; city: City }) {
  const { t } = useTranslation(["meteors", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { id, peak, best, moon, isRadiantNeverUp } = shower;
  const cityName = t(`cities:${city.id}`);
  // 預報本身有數小時誤差，只呈現到整點
  const roundedPeak = new Date(Math.round(peak.getTime() / HOUR) * HOUR);
  const time = formatTime(roundedPeak, locale, city.timeZone);

  let viewing: string;
  if (best) {
    viewing = t("answer.best", {
      city: cityName,
      window: formatWindow(t, best, locale, city.timeZone),
      rate: best.rate,
      moon: t(`moon.${getMoonKey(best.interference, moon.illumination)}`),
    });
  } else if (isRadiantNeverUp) {
    viewing = t("answer.belowHorizon", { city: cityName });
  } else {
    viewing = t("answer.lowRate", { city: cityName });
  }

  return (
    <div className="space-y-4">
      <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="answer.next"
            values={{
              name: t(`names.${id}`),
              date: formatFullDate(roundedPeak, locale, city.timeZone),
              time,
              hour: Number(time.slice(0, 2)),
              city: cityName,
            }}
            components={{
              shower: (
                <Link
                  to={getCityPath(`/meteor-showers/${id}`)}
                  className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                />
              ),
            }}
          />
        </p>
        <p>{viewing}</p>
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("answer.note")}
      </p>
    </div>
  );
}
