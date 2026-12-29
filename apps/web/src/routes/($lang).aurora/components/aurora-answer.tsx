import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import { getDisplayKp } from "@/lib/aurora/display-kp";
import type { HighestKp } from "@/lib/aurora/nights.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { getNeededKp, getOvalDistance, getReach, isDim } from "@/lib/aurora/reach";
import type { Nowcast } from "@/lib/aurora/space-weather.server";

import { formatDay, formatMonthPart, getPeriodText, joinSentences } from "../aurora-format";
import type { LocalDarkNight, LocalNight } from "../local-nights.server";
import { OFFICIAL_PAGES } from "./official-pages";

type AuroraText = TFunction<["aurora"]>;

const KM_PER_DEGREE = 111;
// 接近滿月時，月光才會蓋過比較暗的極光
const BRIGHT_MOON = 0.75;

const SOURCE_LINKS = {
  map: <SourceLink href={OFFICIAL_PAGES.map} />,
  forecast: <SourceLink href={OFFICIAL_PAGES.forecast} />,
};

/** 第一個畫面的答案：所選地點今晚看不看得到極光、什麼時候最有機會，以及為什麼 */
export function AuroraAnswer({
  place,
  night,
  nowcast,
  seasonStart,
  hasKpForecast,
  hasData,
}: {
  place: AuroraPlace;
  night: LocalNight;
  nowcast: Nowcast | null;
  // 夜裡開始夠暗的日子（MM-DD），整年都有時為 null
  seasonStart: string | null;
  hasKpForecast: boolean;
  // false 代表 NOAA 的資料都取不到
  hasData: boolean;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const isDark = night.darkness !== "none";
  const missing = !hasData ? "missing" : isDark && !hasKpForecast && "missingKp";

  return (
    <div
      data-testid="aurora-answer"
      className="max-w-prose space-y-3 text-lg leading-relaxed text-pretty tabular-nums"
    >
      <p className="text-2xl leading-snug font-bold">
        {t(`answer.headline.${isDark ? night.chance : "none"}`)}
      </p>
      {isDark && (
        <p>
          {joinSentences(getReasons(t, night, place, { nowcast, hasKpForecast }, locale), locale)}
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
      {missing && (
        <p>
          <Trans t={t} i18nKey={`answer.${missing}`} components={SOURCE_LINKS} />
        </p>
      )}
      {isDark && night.kp && (
        <p className="text-sm text-muted-foreground">{t("answer.kpMeaning")}</p>
      )}
    </div>
  );
}

/** 哪一晚、幾點最有機會、極光帶會不會到，以及月光 */
function getReasons(
  t: AuroraText,
  night: LocalDarkNight,
  place: AuroraPlace,
  { nowcast, hasKpForecast }: { nowcast: Nowcast | null; hasKpForecast: boolean },
  locale: Locale,
): string[] {
  const { chance, best, kp, cloud, moon } = night;
  const sentences = [getNightText(t, night, locale)];
  if (chance === "slim" && best) {
    sentences.push(
      t("answer.best.slim", { kp: getKpText(t, best.kp, nowcast) }),
      getReachText(t, best.kp, place),
    );
    return sentences;
  }
  if (!best) {
    // 還不能判斷：Kp 或雲量的預報還沒涵蓋整晚
    if (hasKpForecast && kp?.isPartial) {
      sentences.push(t("answer.partialKp", { kp: getKpText(t, kp, nowcast) }));
    }
    if (cloud?.isPartial) {
      sentences.push(t("answer.partialClouds", { cloud: cloud.average }));
    } else if (!cloud) {
      sentences.push(t("answer.futureClouds"));
    }
    return sentences;
  }

  const conditions = {
    window: getPeriodText(t, best),
    kp: getKpText(t, best.kp, nowcast),
    cloud: best.cloud,
  };
  const key = best.isWholeNight ? "whole" : "part";
  if (chance === "cloudy") {
    // 雲量預報還沒涵蓋整晚時，只能說知道的時段都有雲
    const cloudyKey = best.isWholeNight && cloud?.isPartial ? "known" : key;
    sentences.push(
      t(`answer.best.cloudy.${cloudyKey}`, conditions),
      getReachText(t, best.kp, place),
    );
    return sentences;
  }
  sentences.push(
    t(`answer.best.${key}${best.cloud === null ? "NoCloud" : ""}`, conditions),
    getReachText(t, best.kp, place),
  );
  if (isDim(toDisplayKp(best.kp))) sentences.push(t("answer.dim"));
  sentences.push(getMoonText(t, moon.illumination, best.moon));
  if (best.cloud === null) sentences.push(t("answer.unknownClouds"));
  return sentences;
}

const toDisplayKp = ({ max, stormScale }: HighestKp) => getDisplayKp(max, stormScale);

function getNightText(t: AuroraText, night: LocalDarkNight, locale: Locale): string {
  if (night.darkness === "allDay") return t("answer.night.allDay");
  if (night.isInProgress) return t("answer.night.now", { end: night.end });
  return t("answer.night.coming", {
    date: formatDay(night.date, locale),
    period: getPeriodText(t, night),
  });
}

/** 最高的 Kp 與它的來源；預警只代表可能達到，因此附上現在的數字 */
function getKpText(t: AuroraText, highest: HighestKp, nowcast: Nowcast | null): string {
  const kp = toDisplayKp(highest);
  if (highest.source === "warning" && nowcast) {
    const now = getDisplayKp(nowcast.kp, nowcast.stormScale);
    return t(now < kp ? "answer.kp.warningNow" : "answer.kp.warningReached", { kp, now });
  }
  return t(`answer.kp.${highest.source}`, { kp });
}

/** 極光帶離所選地點多遠，看得到時在哪裡 */
function getReachText(t: AuroraText, highest: HighestKp, place: AuroraPlace): string {
  const kp = toDisplayKp(highest);
  const distance = getOvalDistance(place, kp);
  return t(`answer.reach.${getReach(place, kp)}`, {
    kp,
    place: t(`places.${place.id}`),
    // 極光帶的位置只是平均，取到百公里
    km: Math.max(Math.round((distance * KM_PER_DEGREE) / 100), 1) * 100,
    direction: t(`answer.poleward.${place.latitude > 0 ? "north" : "south"}`),
    needed: getNeededKp(place, "low"),
  });
}

/** 最有機會的時段裡有沒有月光 */
function getMoonText(
  t: AuroraText,
  illumination: number,
  visibility: "all" | "part" | "none",
): string {
  if (visibility === "none") return t("answer.moon.none");
  const percent = Math.round(illumination * 100);
  return t(`answer.moon.${visibility}${illumination >= BRIGHT_MOON ? "Bright" : ""}`, { percent });
}
