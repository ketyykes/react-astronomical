import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { NightTimes } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

import { NightBand } from "./night-band";

export function TonightTimes({ tonight, city }: { tonight: NightTimes; city: City }) {
  const { t } = useTranslation(["home", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  const events = [
    { id: "sunset", time: tonight.sunset },
    { id: "duskEnd", time: tonight.duskEnd },
    { id: "dawnStart", time: tonight.dawnStart },
    { id: "sunrise", time: tonight.sunrise },
    { id: "moonrise", time: tonight.moon.moonrise },
    { id: "moonset", time: tonight.moon.moonset },
  ] as const;

  return (
    <ContentSection
      title={t("times.title")}
      note={t("times.note", { city: t(`cities:${city.id}`) })}
    >
      <NightBand tonight={tonight} city={city} />
      <dl className="mt-6 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-6">
        {events.map(({ id, time }) => (
          <div key={id}>
            <dt className="text-sm whitespace-nowrap text-muted-foreground">
              {/* 對應時間帶下方的月亮線段 */}
              {id.startsWith("moon") && (
                <span className="mr-1 inline-block h-1 w-2 bg-moon align-middle" />
              )}
              {t(`times.${id}`)}
            </dt>
            {time ? (
              <dd className="mt-1">
                <time dateTime={time.toISOString()}>
                  <span className="block text-xl tabular-nums">
                    {formatTime(time, locale, city.timeZone)}
                  </span>{" "}
                  <span className="text-xs text-muted-foreground">
                    {formatDate(time, locale, city.timeZone, "short")}
                  </span>
                </time>
              </dd>
            ) : (
              <dd className="mt-1">{t("times.none")}</dd>
            )}
          </div>
        ))}
      </dl>
      <Link
        to={getCityPath("/sun")}
        className="mt-6 inline-flex min-h-11 items-center underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      >
        {t("times.sun")}
      </Link>
    </ContentSection>
  );
}
