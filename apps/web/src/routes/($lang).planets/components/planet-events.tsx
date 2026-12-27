import { cn } from "@react-astronomical/ui/lib/utils";
import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import type { UpcomingPlanetEvent } from "@/lib/astronomy/planet-events.server";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";
import { formatFullDate, formatTime, getLocalDate } from "@/lib/format-time";

import { getPositionText, type PlanetsText } from "../planet-text";
import { PlanetGlyph } from "./planet-glyph";

// 滿月的平均視直徑（度）
const FULL_MOON_DIAMETER = 0.5;

export function PlanetEvents({ events, city }: { events: UpcomingPlanetEvent[]; city: City }) {
  const { t } = useTranslation(["planets", "cities"]);
  const cityName = t(`cities:${city.id}`);
  const visible = events.filter(({ view }) => view.isVisible);
  const hidden = events.filter(({ view }) => !view.isVisible);

  return (
    <ContentSection title={t("events.title")} note={t("events.note", { city: cityName })}>
      <p className="mb-6 max-w-prose text-sm leading-relaxed text-pretty">
        <Trans
          t={t}
          i18nKey="events.warning"
          components={{
            safety: <SourceLink href="https://science.nasa.gov/eclipses/safety/" />,
          }}
        />
      </p>
      <EventList events={visible} city={city} />
      {hidden.length > 0 && (
        <details className="mt-4">
          <summary className="w-fit cursor-pointer py-1 underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2">
            {t("events.hiddenSummary", { city: cityName, count: hidden.length })}
          </summary>
          <div className="mt-4">
            <EventList events={hidden} city={city} />
          </div>
        </details>
      )}
    </ContentSection>
  );
}

function EventList({ events, city }: { events: UpcomingPlanetEvent[]; city: City }) {
  return (
    <ol className="border-t border-foreground">
      {events.map((event) => (
        <EventRow key={`${event.type}-${event.time.toISOString()}`} event={event} city={city} />
      ))}
    </ol>
  );
}

function EventRow({ event, city }: { event: UpcomingPlanetEvent; city: City }) {
  const { t } = useTranslation(["planets", "common", "cities"]);
  const { locale } = useLocale();
  const planets = event.type === "conjunction" ? event.planets : [event.planet];
  const { isVisible } = event.view;
  const sentences = [getFactText(t, event, locale), ...getViewTexts(t, event, city, locale)];

  return (
    <li
      className={cn(
        "grid grid-cols-[3rem_1fr] gap-x-3 border-b py-4 sm:grid-cols-[8.5rem_3rem_1fr] sm:gap-x-4",
        !isVisible && "text-muted-foreground",
      )}
    >
      <time
        dateTime={getLocalDate(event.date, city.timeZone)}
        className="col-start-2 text-sm tabular-nums sm:col-start-1 sm:leading-7"
      >
        {formatFullDate(event.date, locale, city.timeZone)}
      </time>{" "}
      <span
        className={cn(
          "col-start-1 row-start-2 flex h-7 items-center justify-center sm:col-start-2 sm:row-start-1",
          !isVisible && "opacity-50",
        )}
      >
        {planets.map((id) => (
          <PlanetGlyph key={id} id={id} className="size-6" />
        ))}
      </span>
      <div className="col-start-2 min-w-0 sm:col-start-3 sm:row-start-1">
        <h3 className="text-lg font-bold">{getEventName(t, event)}</h3>
        <p className="mt-1 leading-relaxed text-pretty tabular-nums">
          {/* 英文句子之間需要空格，中文不用 */}
          {sentences.join(locale === "en" ? " " : "")}
        </p>
      </div>
    </li>
  );
}

function getEventName(t: PlanetsText, event: UpcomingPlanetEvent): string {
  if (event.type === "conjunction") {
    const [first, second] = event.planets;
    return t("events.names.conjunction", {
      first: t(`names.${first}`),
      second: t(`names.${second}`),
    });
  }
  const planet = t(`names.${event.planet}`);
  if (event.type === "elongation") {
    return t(`events.names.elongation.${event.direction}`, { planet });
  }
  return t("events.names.opposition", { planet });
}

/** 角距換算成滿月的寬度，讓沒有角度概念的人也能想像 */
function getMoonWidths(t: PlanetsText, separation: number): string {
  const widths = separation / FULL_MOON_DIAMETER;
  if (widths < 0.9) {
    return t("events.moonWidths.under");
  }
  if (widths < 1.1) {
    return t("events.moonWidths.about");
  }
  if (widths < 1.5) {
    return t("events.moonWidths.over");
  }
  return t("events.moonWidths.many", { count: Math.round(widths) });
}

function getFactText(t: PlanetsText, event: UpcomingPlanetEvent, locale: Locale): string {
  if (event.type === "opposition") {
    return t("events.facts.opposition", { planet: t(`names.${event.planet}`) });
  }
  if (event.type === "elongation") {
    return t(`events.facts.elongation.${event.direction}`, {
      planet: t(`names.${event.planet}`),
      degrees: Math.round(event.separation),
    });
  }
  if (event.separation < 0.1) {
    return t("events.facts.veryClose");
  }
  return t("events.facts.conjunction", {
    degrees: formatNumber(event.separation, locale, 1),
    comparison: getMoonWidths(t, event.separation),
  });
}

function getViewTexts(
  t: PlanetsText,
  { view }: UpcomingPlanetEvent,
  city: City,
  locale: Locale,
): string[] {
  if (!view.isVisible) {
    return [t(`events.hidden.${view.reason}`, { city: t(`cities:${city.id}`) })];
  }

  const time = formatTime(view.bestTime, locale, city.timeZone);
  const position = getPositionText(t, view);
  if (!("period" in view)) {
    const isMorning = Number(formatTime(view.bestTime, "en", city.timeZone).slice(0, 2)) < 12;
    return [t(isMorning ? "events.views.morning" : "events.views.evening", { time, position })];
  }

  // 該項標示的是觀賞夜開始的日期，最佳時刻已過午夜時要註明
  const isNextDay =
    getLocalDate(view.bestTime, city.timeZone) !== getLocalDate(view.start, city.timeZone);
  const visibleText = t(
    view.period === "allNight" ? "events.views.allNight" : "events.views.partOfNight",
    {
      time: isNextDay ? t("events.views.nextDay", { time }) : time,
      position,
      start: formatTime(view.start, locale, city.timeZone),
      end: formatTime(view.end, locale, city.timeZone),
    },
  );
  return view.equipment === "binoculars"
    ? [visibleText, t("events.views.binoculars")]
    : [visibleText];
}
