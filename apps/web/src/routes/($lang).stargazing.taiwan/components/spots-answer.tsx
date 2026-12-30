import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatDate, formatTime } from "@/lib/format-time";
import { getMoonText } from "@/lib/moonlight";
import { getNightWindow } from "@/lib/night-window";
import type { SpotNights, SpotPick } from "@/lib/stargazing-spots/spot-nights.server";
import { STARGAZING_SPOTS } from "@/lib/stargazing-spots/spots";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";

/** 開頭的答案：今晚哪個地點的雲最少、什麼時段；雲都太多時改說接下來哪一晚比較少 */
export function SpotsAnswer({
  nights: { startsTonight, updatedAt, spots, clearest, later },
}: {
  nights: SpotNights;
}) {
  const { t } = useTranslation(["stargazing-spots", "sky"]);
  const { t: tStargazing } = useTranslation(["stargazing"]);
  const { locale } = useLocale();
  const pick = clearest ?? later;
  const when = t(startsTonight ? "answer.tonight" : "answer.next");

  function describe({ id, night: { date, window } }: SpotPick) {
    const { kind, values } = getNightWindow(window!, date, locale, TAIWAN_TIME_ZONE);
    return {
      name: t(`spots.${id}.name`),
      place: t(`spots.${id}.place`),
      date: formatDate(new Date(`${date}T12:00:00+08:00`), locale, TAIWAN_TIME_ZONE),
      window: t(`sky:windows.${kind}`, values),
      // 前面已經寫出是哪一晚
      nightWindow: t(`sky:nightWindows.${kind}`, values),
      cloud: Math.round(window!.cloud),
    };
  }

  // 預報可能沒有涵蓋第一晚
  const missingCount = spots.filter(({ nights }) => nights[0].rating === "unknown").length;
  const hasForecast = missingCount < spots.length;
  const sentences = startsTonight ? [] : [t("answer.over")];
  if (!hasForecast) {
    sentences.push(t("answer.unknown"));
  } else if (clearest) {
    sentences.push(
      t(clearest.night.rating === "good" ? "answer.good" : "answer.mixed", {
        when,
        ...describe(clearest),
      }),
    );
    const others = spots.filter(
      ({ spot, nights }) => spot.id !== clearest.id && nights[0].rating === "good",
    );
    if (others.length > 0) {
      sentences.push(t("answer.others", { count: others.length }));
    }
    if (missingCount > 0) {
      sentences.push(t("answer.missing", { count: missingCount }));
    }
    sentences.push(getMoonText(tStargazing, clearest.night));
  } else {
    sentences.push(
      missingCount > 0
        ? t("answer.poorPartial", { when, count: missingCount })
        : t("answer.poor", { when }),
    );
    if (later) {
      sentences.push(
        t(
          later.night.rating === "good" ? "answer.laterGood" : "answer.laterMixed",
          describe(later),
        ),
      );
    } else {
      const isAllPoor = spots.every(({ nights }) =>
        nights.slice(1).every(({ rating }) => rating === "poor"),
      );
      sentences.push(t(isAllPoor ? "answer.laterNone" : "answer.laterUnknown"));
    }
  }

  return (
    <div data-testid="spots-answer" className="max-w-prose space-y-4 tabular-nums">
      <p className="text-lg leading-relaxed text-pretty">
        {sentences.join(locale === "en" ? " " : "")}
      </p>
      {pick && hasForecast && (
        <p className="leading-relaxed text-pretty">
          <Trans
            t={t}
            i18nKey="answer.official"
            values={{ name: t(`spots.${pick.id}.name`) }}
            components={{
              official: (
                <SourceLink href={STARGAZING_SPOTS.find(({ id }) => id === pick.id)!.officialUrl} />
              ),
            }}
          />
        </p>
      )}
      {updatedAt && (
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("answer.limits")}
          {locale === "en" && " "}
          {t("answer.updated", {
            date: formatDate(updatedAt, locale, TAIWAN_TIME_ZONE),
            time: formatTime(updatedAt, locale, TAIWAN_TIME_ZONE),
          })}
        </p>
      )}
    </div>
  );
}
