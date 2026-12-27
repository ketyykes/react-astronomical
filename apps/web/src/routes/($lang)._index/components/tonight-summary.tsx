import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { Tonight } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

/** 今晚重點的文字版，讓螢幕報讀器與爬蟲不必讀星圖也有答案 */
export function TonightSummary({ tonight, city }: { tonight: Tonight; city: City }) {
  const { t } = useTranslation(["home", "sky", "cities"]);
  const { locale } = useLocale();
  const { sunset, duskEnd, moon, planets } = tonight;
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

  if (planets.length > 0) {
    const names = planets.map(({ id }) => t(`sky:planets.${id}`));
    sentences.push(t("summary.planets", { planets: new Intl.ListFormat(locale).format(names) }));
  } else {
    sentences.push(t("summary.noPlanets"));
  }

  // 英文句子之間需要空格，中文不用
  return (
    <p className="text-lg leading-relaxed text-pretty">
      {sentences.join(locale === "en" ? " " : "")}
    </p>
  );
}
