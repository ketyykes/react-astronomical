import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import type { AuroraPlace } from "@/lib/aurora/places";
import { getNeededKp } from "@/lib/aurora/reach";

import { formatMonthPart, getDisplayKp, getPeriodText } from "../aurora-format";
import type { LocalDarkNight, LocalNight } from "../local-nights.server";
import { OFFICIAL_PAGES } from "./official-pages";

type AuroraText = TFunction<["aurora"]>;

const KM_PER_DEGREE = 111;

/** 第一個畫面的答案：所選地點今晚看不看得到極光，以及為什麼。hasData 為 false 代表 NOAA 的資料都取不到 */
export function AuroraAnswer({
  place,
  night,
  seasonStart,
  hasData,
}: {
  place: AuroraPlace;
  night: LocalNight;
  // 夜裡開始夠暗的日子（MM-DD），整年都有時為 null
  seasonStart: string | null;
  hasData: boolean;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const isDark = night.darkness !== "none";

  return (
    <div
      data-testid="aurora-answer"
      className="max-w-prose space-y-3 text-lg leading-relaxed text-pretty tabular-nums"
    >
      <p className="text-2xl leading-snug font-bold">
        {t(`answer.headline.${isDark ? night.chance : "none"}`)}
      </p>
      {isDark && night.kp && <p>{getReason(t, night, place, locale)}</p>}
      {isDark && !night.kp && (
        <p>
          <Trans
            t={t}
            i18nKey={hasData ? "answer.missingKp" : "answer.missing"}
            components={{
              map: <SourceLink href={OFFICIAL_PAGES.map} />,
              forecast: <SourceLink href={OFFICIAL_PAGES.forecast} />,
            }}
          />
        </p>
      )}
      {!isDark && seasonStart && (
        <p>
          {t("answer.season", {
            place: t(`places.${place.id}`),
            start: formatMonthPart(t, seasonStart, locale),
          })}
        </p>
      )}
    </div>
  );
}

/** 極光帶會不會到、亮不亮，以及雲量 */
function getReason(
  t: AuroraText,
  { kp, reach, distance, clouds }: LocalDarkNight,
  place: AuroraPlace,
  locale: Locale,
): string {
  if (!kp || !reach || distance === null) return "";

  const value = getDisplayKp(kp.max, kp.stormScale);
  const oval = t(`answer.reach.${reach}`, {
    place: t(`places.${place.id}`),
    // 極光帶的位置只是平均，取到百公里
    km: Math.max(Math.round((distance * KM_PER_DEGREE) / 100), 1) * 100,
    direction: t(`answer.poleward.${place.latitude > 0 ? "north" : "south"}`),
    needed: getNeededKp(place).horizon,
  });
  const sentences = [t(`answer.kp.${kp.source ?? "forecast"}`, { kp: value }) + oval];
  if (reach === "overhead" && value <= 2) sentences.push(t("answer.dim"));
  // 太遠時，有沒有雲都看不到
  if (reach !== "beyond") sentences.push(getCloudText(t, clouds));
  return sentences.join(locale === "en" ? " " : "");
}

function getCloudText(
  t: AuroraText,
  { rating, window, minCloud }: LocalDarkNight["clouds"],
): string {
  if (window && (rating === "good" || rating === "mixed")) {
    return t(`answer.clouds.${rating}`, { window: getPeriodText(t, window), cloud: window.cloud });
  }
  if (rating === "poor" && minCloud !== null) {
    return minCloud === 100
      ? t("answer.clouds.overcast")
      : t("answer.clouds.poor", { cloud: Math.floor(minCloud) });
  }
  return t("answer.clouds.unknown");
}
