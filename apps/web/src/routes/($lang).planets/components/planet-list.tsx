import { cn } from "@react-astronomical/ui/lib/utils";
import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { PlanetGlyph } from "@/components/planet-glyph";
import { PlanetStateText } from "@/components/planet-state-text";
import { useLocale } from "@/hooks/use-locale";
import type { HiddenPlanetNight } from "@/lib/astronomy/planets.server";
import type { PlanetTonight } from "@/lib/astronomy/tonight-outlook.server";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";
import type resources from "@/locales";

import { getPlanetGroup, getPositionText } from "../planet-text";

type ConstellationKey = keyof (typeof resources)["zh-TW"]["planets"]["constellations"];

export function PlanetList({
  planets,
  isTonight,
  nightDate,
  city,
}: {
  planets: (PlanetTonight | HiddenPlanetNight)[];
  // 那一晚開始的日期
  nightDate: string;
  // 只有今晚有雲量
  isTonight: boolean;
  city: City;
}) {
  const { t } = useTranslation(["planets", "cities"]);
  const { locale } = useLocale();
  const notes = [t("list.note", { city: t(`cities:${city.id}`) })];
  if (isTonight) notes.push(t("list.cloudNote"));

  return (
    <ContentSection title={t("list.title")} note={notes.join(locale === "en" ? " " : "")}>
      <ul className="border-t border-foreground">
        {planets.map((planet) => (
          <li
            key={planet.id}
            className="grid grid-cols-[2rem_1fr] gap-x-3 border-b py-4 sm:grid-cols-[2.5rem_1fr] sm:gap-x-5"
          >
            <PlanetGlyph id={planet.id} className="size-8 sm:size-10" />
            <div className="min-w-0 self-center">
              {planet.isVisible ? (
                <VisiblePlanet planet={planet} nightDate={nightDate} city={city} />
              ) : (
                <HiddenPlanet planet={planet} />
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("list.telescope")}
      </p>
    </ContentSection>
  );
}

function VisiblePlanet({
  planet,
  nightDate,
  city,
}: {
  planet: PlanetTonight;
  nightDate: string;
  city: City;
}) {
  const { t } = useTranslation(["planets", "common", "cities"]);
  const { locale } = useLocale();
  const { id, start, end, bestTime, magnitude, constellation, equipment } = planet;
  const { current, clouds } = planet;
  const { timeZone } = city;

  const getMoment = (date: Date) =>
    `${formatDate(date, locale, timeZone, "short")} ${formatTime(date, locale, timeZone)}`;
  // 起訖在同一天時，日期只寫一次
  const isSameDay = getLocalDate(start, timeZone) === getLocalDate(end, timeZone);

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-lg font-bold">{t(`names.${id}`)}</h3>{" "}
        <span className="text-sm">
          {t(`list.periods.${getPlanetGroup(planet, nightDate, timeZone)}`)}
        </span>
      </div>
      {current && (
        <p
          data-testid="planet-state"
          className={cn(
            "mt-1 leading-relaxed tabular-nums",
            current.state === "up" ? "font-bold" : "text-muted-foreground",
          )}
        >
          {current.state === "up" ? (
            t("list.now", { position: getPositionText(t, current) })
          ) : (
            <PlanetStateText planet={planet} city={city} />
          )}
        </p>
      )}
      <p className="mt-1 leading-relaxed text-pretty tabular-nums">
        <Trans
          t={t}
          i18nKey="list.when"
          values={{
            start: getMoment(start),
            end: isSameDay ? formatTime(end, locale, timeZone) : getMoment(end),
            best: formatTime(bestTime, locale, timeZone),
            position: getPositionText(t, planet),
          }}
          components={{
            start: <time dateTime={start.toISOString()} />,
            end: <time dateTime={end.toISOString()} />,
            best: <time dateTime={bestTime.toISOString()} />,
          }}
        />
      </p>
      <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums *:flex *:gap-x-1.5 [&_dt]:text-muted-foreground">
        <div>
          <dt>{t("list.magnitude")}</dt>{" "}
          <dd>{t("list.magnitudeValue", { magnitude: formatNumber(magnitude, locale, 1) })}</dd>
        </div>
        <div>
          <dt>{t("list.constellation")}</dt>{" "}
          <dd>{t(`constellations.${constellation as ConstellationKey}`)}</dd>
        </div>
        <div>
          <dt>{t("list.equipment")}</dt> <dd>{t(`list.equipments.${equipment}`)}</dd>
        </div>
        {clouds && (
          <div>
            <dt>{t("list.cloud")}</dt> <dd>{formatCloudRange(clouds)}</dd>
          </div>
        )}
      </dl>
    </>
  );
}

function formatCloudRange(clouds: { min: number; max: number }): string {
  const [min, max] = [Math.round(clouds.min), Math.round(clouds.max)];
  return min === max ? `${min}%` : `${min}–${max}%`;
}

function HiddenPlanet({ planet: { id, reason } }: { planet: HiddenPlanetNight }) {
  const { t } = useTranslation("planets");

  return (
    <div className="text-muted-foreground">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-lg font-bold">{t(`names.${id}`)}</h3>{" "}
        <span className="text-sm">{t("list.hidden")}</span>
      </div>
      <p className="mt-1 leading-relaxed text-pretty">{t(`list.reasons.${reason}`)}</p>
    </div>
  );
}
