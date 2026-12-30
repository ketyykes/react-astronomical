import { cn } from "@react-astronomical/ui/lib/utils";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { CalendarLinks } from "@/components/calendar-links";
import { ContentSection } from "@/components/content-section";
import { EclipseGlyph } from "@/components/eclipse-glyph";
import { MoonDisc } from "@/components/moon-disc";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { UpcomingItem } from "@/lib/astronomy/upcoming-items.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { getPercent } from "@/lib/eclipse-format";
import { getEventName } from "@/lib/event-name";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatTime } from "@/lib/format-time";

import { formatMagnitude } from "./format-magnitude";
import { MeteorGlyph } from "./meteor-glyph";

export function UpcomingEvents({
  events,
  calendarYear,
  city,
  origin,
}: {
  events: UpcomingItem[];
  // 整年天象連到哪一年
  calendarYear: number;
  city: City;
  origin: string;
}) {
  const { t } = useTranslation(["events", "cities"]);
  const getCityPath = useCityPath();

  return (
    <ContentSection
      title={t("upcoming.title")}
      note={t("upcoming.note", { city: t(`cities:${city.id}`) })}
    >
      <ol className="border-t border-foreground">
        {events.map((event) => (
          <li key={event.id} className="border-b">
            <EventRow event={event} city={city} />
          </li>
        ))}
      </ol>
      <p className="mt-4">
        <Link
          to={getCityPath(`/calendar/${calendarYear}`)}
          className="inline-block py-1 underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("upcoming.wholeYear", { year: calendarYear })}
        </Link>
      </p>
      <div className="mt-6">
        <CalendarLinks city={city} origin={origin} />
      </div>
    </ContentSection>
  );
}

function EventRow({ event, city }: { event: UpcomingItem; city: City }) {
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { name, details } = useEventText(event, city);

  return (
    <Link
      to={getCityPath(event.path)}
      className="group grid grid-cols-[5.5rem_1.75rem_minmax(0,1fr)_1rem] items-center gap-x-3 py-4 outline-ring focus-visible:outline-2 sm:grid-cols-[7rem_2.25rem_1fr_1rem] sm:gap-x-5 max-[20rem]:grid-cols-1"
    >
      <span className="whitespace-nowrap">
        <Countdown when={event.when} />{" "}
        <time
          dateTime={event.time.toISOString()}
          className="mt-1 block text-sm text-muted-foreground tabular-nums"
        >
          {formatDate(event.time, locale, city.timeZone, "short")}
        </time>
      </span>{" "}
      <EventGlyph event={event} city={city} />
      {/* 字級放大時欄位變窄，很長的英文名稱可以在字中間換行 */}
      <span className="grid gap-y-1 wrap-anywhere">
        <span className="font-bold underline decoration-transparent underline-offset-4 group-hover:decoration-current first-letter:uppercase">
          {name}
        </span>{" "}
        <span className="text-sm leading-relaxed text-pretty tabular-nums">{details}</span>
      </span>
      <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
    </Link>
  );
}

function Countdown({ when }: { when: UpcomingItem["when"] }) {
  const { t } = useTranslation("events");

  if (typeof when === "string") {
    // 英文的 Tomorrow 較長，手機上縮小才放得進欄位
    return <span className="block text-lg leading-none sm:text-2xl">{t(`upcoming.${when}`)}</span>;
  }
  return (
    <span className="block text-sm leading-none">
      <span className="text-2xl leading-none tabular-nums">{when}</span> {t("upcoming.days")}
    </span>
  );
}

function EventGlyph({ event, city }: { event: UpcomingItem; city: City }) {
  const className = "size-7 sm:size-9";

  if (event.type === "meteorShower") {
    return <MeteorGlyph className={className} />;
  }
  if (event.type === "conjunction") {
    return (
      <svg viewBox="-12 -12 24 24" aria-hidden className={cn("shrink-0", className)}>
        <circle cx="-4" cy="3" r="4.5" className="fill-planet" />
        <circle cx="5" cy="-4" r="3" className="fill-planet" />
      </svg>
    );
  }
  if (event.type === "marsOpposition" || event.type === "opposition") {
    return (
      <svg viewBox="-12 -12 24 24" aria-hidden className={cn("shrink-0", className)}>
        <circle r="7" className="fill-planet" />
      </svg>
    );
  }
  if (event.type === "moonApproach") {
    return (
      <svg viewBox="-12 -12 24 24" aria-hidden className={cn("shrink-0", className)}>
        <circle cx="-3" cy="2" r="7" className="fill-moon" />
        <circle cx="8" cy="-7" r="2.5" className="fill-planet" />
      </svg>
    );
  }
  if (event.type === "fullMoon") {
    return <MoonDisc phaseAngle={180} flipped={city.latitude < 0} detailed className={className} />;
  }
  return <EclipseGlyph {...event} className={className} />;
}

function useEventText(event: UpcomingItem, city: City): { name: string; details: string } {
  const { t } = useTranslation(["events", "meteors", "eclipses", "sky", "common"]);
  const { locale } = useLocale();
  const name = getEventName(t, event);
  const time = formatTime(event.time, locale, city.timeZone);

  if (event.type === "meteorShower") {
    return {
      name,
      details: t("upcoming.details.meteorShower", {
        begin: time,
        end: formatTime(event.end, locale, city.timeZone),
        rate: event.rate,
      }),
    };
  }
  if (event.type === "conjunction") {
    const detailsKey = event.isMorning ? "conjunctionMorning" : "conjunctionEvening";
    return {
      name,
      details: t(`upcoming.details.${detailsKey}`, {
        time,
        direction: t(`common:directions.${getDirectionKey(event.azimuth)}`),
        separation: formatNumber(event.separation, locale, 1),
      }),
    };
  }
  if (event.type === "opposition") {
    return {
      name,
      details: t("upcoming.details.opposition", {
        begin: time,
        end: formatTime(event.end, locale, city.timeZone),
        magnitude: formatMagnitude(event.magnitude),
      }),
    };
  }
  if (event.type === "marsOpposition") {
    return {
      name,
      details: t("upcoming.details.marsOpposition", {
        begin: time,
        end: formatTime(event.end, locale, city.timeZone),
        magnitude: formatMagnitude(event.magnitude),
      }),
    };
  }
  if (event.type === "moonApproach") {
    const detailsKey = event.isHidden ? "moonHidesPlanet" : "moonApproach";
    return {
      name,
      details: t(`upcoming.details.${detailsKey}`, {
        time,
        separation: formatNumber(event.separation, locale, 1),
      }),
    };
  }
  if (event.type === "fullMoon") {
    const detailsKey = event.isDaytime ? "fullMoonDaytime" : "fullMoon";
    // 只在名稱標出超級月亮，時刻的說法不變
    return {
      name: event.isSuper ? t("upcoming.superMoon") : name,
      details: t(`upcoming.details.${detailsKey}`, { time }),
    };
  }
  const { type, kind, obscuration } = event;
  const detailsKey = kind === "total" ? (`${type}Total` as const) : type;
  return {
    name,
    details: t(`upcoming.details.${detailsKey}`, { time, percent: getPercent(obscuration) }),
  };
}
