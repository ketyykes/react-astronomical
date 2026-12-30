import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { toLocalMoment } from "@/lib/astronomy/sky-time";
import type { PlanetTonight, TonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";
import { getNightWindow } from "@/lib/night-window";
import { getPositionText } from "@/lib/planet-text";
import type resources from "@/locales";

import type { PlanetDetails } from "../planet-details.server";

type ConstellationKey = keyof (typeof resources)["zh-TW"]["planets"]["constellations"];

const LINK_CLASS =
  "underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 第一句話回答看不看得到，接著寫幾點、在哪裡；看不到時寫原因與下一次 */
export function PlanetAnswer({
  details: { id, planet, cloudLevel, next, figure },
  outlook,
  night,
  now,
  city,
}: {
  details: PlanetDetails;
  // 只有今晚有
  outlook: TonightOutlook | null;
  night: string;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["planet-pages", "planets", "sky", "common", "cities"]);
  // 和行星頁共用的句子
  const { t: tPlanets } = useTranslation(["planets", "common", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { timeZone } = city;
  const separator = locale === "en" ? " " : "";

  function getSkyPath(): string {
    if (!figure) return "/sky";
    const { date, time } = toLocalMoment(figure.time.getTime(), timeZone);
    return `/sky?${new URLSearchParams({ date, time })}`;
  }

  if (!planet.isVisible) {
    return (
      <div className="space-y-3">
        <p className="max-w-prose text-2xl leading-snug font-bold text-pretty">
          {t("verdict.hidden", { reason: t(`planets:list.reasons.${planet.reason}`) })}
        </p>
        {next && (
          <p className="max-w-prose text-lg leading-relaxed text-pretty">
            <Trans
              t={tPlanets}
              i18nKey={`list.next.${next.session}`}
              values={{ date: formatNextDate(next) }}
              components={{
                night: (
                  <Link
                    to={getCityPath(`/planets/${id}?date=${next.night}`)}
                    className={LINK_CLASS}
                  />
                ),
              }}
            />
          </p>
        )}
      </div>
    );
  }

  function formatNextDate({ night: nextNight, session }: NonNullable<typeof next>): string {
    // 午夜後的日期是當天早上；一年內的不寫年份
    const date = session === "afterMidnight" ? addDays(nextNight, 1) : nextNight;
    const format = date < addDays(night, 365) ? formatDate : formatFullDate;
    return format(new Date(date), locale, "UTC");
  }

  const formatMoment = (date: Date) => formatTime(date, locale, timeZone);

  function getVerdict({ start, end, current }: PlanetTonight): string {
    const { kind, values } = getNightWindow({ start, end }, night, locale, timeZone);
    const window = t(`sky:nightWindows.${kind}`, values);
    if (!outlook) return t("verdict.other", { window });
    if (now >= end) return t("verdict.over", { window: t(`sky:windows.${kind}`, values) });
    if (current?.state === "up") {
      return t(`verdict.now.${outlook.verdict ?? "unknown"}`);
    }
    const level = cloudLevel ?? "unknown";
    if (current) {
      return t(`verdict.later.${level}`, { start: formatMoment(start), end: formatMoment(end) });
    }
    return t(`verdict.before.${level}`, { window });
  }

  const { current, clouds, bestTime, magnitude, constellation, end } = planet;
  const isUp = current?.state === "up";
  const sentences = [
    isUp &&
      t("detail.now", { position: getPositionText(tPlanets, current), end: formatMoment(end) }),
    // 時段過了就不再說最高的時刻
    (!outlook || bestTime > now) &&
      t("detail.best", {
        time: formatMoment(bestTime),
        position: getPositionText(tPlanets, planet),
      }),
    t("detail.looks", {
      magnitude: formatNumber(magnitude, locale, 1),
      constellation: t(`planets:constellations.${constellation as ConstellationKey}`),
    }),
    t(`detail.hints.${id}`),
    clouds && !isUp && t("detail.cloud", { range: formatRange(clouds) }),
  ].filter((sentence) => typeof sentence === "string");

  return (
    <div className="space-y-3">
      <p className="max-w-prose text-2xl leading-snug font-bold text-pretty tabular-nums">
        {getVerdict(planet)}
      </p>
      <p className="max-w-prose text-lg leading-relaxed text-pretty tabular-nums">
        {sentences.join(separator)}
      </p>
      <Link
        to={getCityPath(getSkyPath())}
        className={`inline-flex min-h-11 items-center ${LINK_CLASS}`}
      >
        {t("sky")}
      </Link>
    </div>
  );
}

function formatRange({ min, max }: { min: number; max: number }): string {
  const [low, high] = [Math.round(min), Math.round(max)];
  return low === high ? `${low}%` : `${low}–${high}%`;
}
