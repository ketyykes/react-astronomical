import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { NightTimes } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

/** 這一晚的日落、天色全黑與月相，補充開頭的結論 */
export function TonightSummary({ tonight, city }: { tonight: NightTimes; city: City }) {
  const { t } = useTranslation(["home", "sky", "cities"]);
  const { locale } = useLocale();
  const { sunset, duskEnd, moon } = tonight;
  const sentences: string[] = [];

  if (sunset) {
    const values = {
      city: t(`cities:${city.id}`),
      date: formatDate(sunset, locale, city.timeZone),
      sunset: formatTime(sunset, locale, city.timeZone),
    };
    if (duskEnd) {
      const time = formatTime(duskEnd, locale, city.timeZone);
      sentences.push(t("summary.darkNight", { ...values, duskEnd: time }));
    } else {
      sentences.push(t("summary.brightNight", values));
    }
  }

  sentences.push(
    t("summary.moon", {
      phase: t(`sky:moonPhases.${moon.phase}`),
      percent: Math.round(moon.illumination * 100),
    }),
  );

  // 英文句子之間需要空格，中文不用
  return (
    <p className="leading-relaxed text-pretty text-muted-foreground tabular-nums">
      {sentences.join(locale === "en" ? " " : "")}
    </p>
  );
}
