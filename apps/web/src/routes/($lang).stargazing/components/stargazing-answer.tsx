import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { StargazingNight } from "@/lib/astronomy/stargazing.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";
import { getNightWindow } from "@/lib/night-window";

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
      getMoonText(t, night),
    );
    if (night.isTooLate) {
      sentences.push(t("answer.tooLate"));
    }
  } else if (rating === "poor") {
    sentences.push(
      t(minCloud === 100 ? "answer.overcast" : "answer.poor", {
        ...values,
        window: formatWindow(dark),
        cloud: Math.floor(minCloud ?? 0),
      }),
    );
    if (night.hasBriefBreak) {
      sentences.push(t("sky:briefBreak"));
    }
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
  { windowMoon, isMoonlit, moonIllumination }: StargazingNight,
): string {
  const percent = Math.round(moonIllumination * 100);
  if (windowMoon === "none") {
    return t("answer.moonDown");
  }
  if (!isMoonlit) {
    return t("answer.moonDim", { percent });
  }
  return t(windowMoon === "all" ? "answer.moonlit" : "answer.moonlitPart", { percent });
}
