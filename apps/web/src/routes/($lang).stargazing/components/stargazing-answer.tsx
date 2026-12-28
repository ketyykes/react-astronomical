import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { StargazingNight } from "@/lib/astronomy/stargazing.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";
import { getNightWindow } from "@/lib/night-window";

import { getMoonPresence } from "../stargazing-format";

/** 開頭的答案：今晚適不適合、時段、雲量與月光；今晚的天黑時段已過時改說下一晚 */
export function StargazingAnswer({
  nights: [tonight, next],
  updatedAt,
  city,
}: {
  nights: StargazingNight[];
  updatedAt: Date | null;
  city: City;
}) {
  const { t } = useTranslation(["stargazing", "sky", "cities"]);
  const { locale } = useLocale();
  const night = tonight.isOver ? next : tonight;
  const { rating, window, minCloud, dark, date } = night;
  const values = {
    city: t(`cities:${city.id}`),
    when: t(tonight.isOver ? "answer.next" : "answer.tonight"),
  };
  const formatWindow = (period: { start: Date; end: Date }) => {
    const { kind, values: times } = getNightWindow(period, date, locale, city.timeZone);
    return t(`sky:windows.${kind}`, times);
  };

  const sentences = tonight.isOver ? [t("answer.over")] : [];
  if (window && (rating === "good" || rating === "mixed")) {
    sentences.push(
      t(`answer.${rating}`, {
        ...values,
        window: formatWindow(window),
        cloud: Math.round(window.cloud),
      }),
      getMoonText(t, night, window),
    );
  } else if (rating === "poor") {
    sentences.push(
      t("answer.poor", {
        ...values,
        window: formatWindow(dark),
        cloud: Math.floor(minCloud ?? 0),
      }),
    );
  } else {
    sentences.push(t("answer.unknown", values));
  }
  if (!night.hasDarkness) {
    sentences.push(t("answer.bright"));
  }

  return (
    <div data-testid="stargazing-answer" className="max-w-prose space-y-4 tabular-nums">
      <p className="text-lg leading-relaxed text-pretty">
        {sentences.join(locale === "en" ? " " : "")}
      </p>
      {updatedAt && (
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("answer.limits")}
          {locale === "en" && " "}
          {t("answer.updated", {
            city: values.city,
            date: formatDate(updatedAt, locale, city.timeZone),
            time: formatTime(updatedAt, locale, city.timeZone),
          })}
        </p>
      )}
    </div>
  );
}

/** 建議時段的月光 */
function getMoonText(
  t: TFunction<["stargazing"]>,
  { hours, isMoonlit, moonIllumination }: StargazingNight,
  { start, end }: { start: Date; end: Date },
): string {
  const presence = getMoonPresence(hours.filter(({ time }) => time >= start && time < end));
  const percent = Math.round(moonIllumination * 100);
  if (presence === "none") {
    return t("answer.moonDown");
  }
  if (!isMoonlit) {
    return t("answer.moonDim", { percent });
  }
  return t(presence === "all" ? "answer.moonlit" : "answer.moonlitPart", { percent });
}
