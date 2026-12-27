import { cn } from "@react-astronomical/ui/lib/utils";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { EclipseGlyph } from "@/components/eclipse-glyph";
import { MoonDisc } from "@/components/moon-disc";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { getPercent } from "@/lib/eclipse-format";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatTime } from "@/lib/format-time";

import type { UpcomingItem } from "../upcoming-items.server";
import { formatMagnitude } from "./format-magnitude";
import { MeteorGlyph } from "./meteor-glyph";

export function UpcomingEvents({
  events,
  city,
  origin,
}: {
  events: UpcomingItem[];
  city: City;
  origin: string;
}) {
  const { t } = useTranslation(["events", "cities"]);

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
      <CalendarLinks city={city} origin={origin} />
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
      className="group grid grid-cols-[5.5rem_1.75rem_1fr_1rem] items-center gap-x-3 py-4 outline-ring focus-visible:outline-2 sm:grid-cols-[7rem_2.25rem_1fr_1rem] sm:gap-x-5"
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
      <span className="grid gap-y-1">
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
  if (event.type === "fullMoon") {
    return <MoonDisc phaseAngle={180} flipped={city.latitude < 0} detailed className={className} />;
  }
  return <EclipseGlyph {...event} className={className} />;
}

function useEventText(event: UpcomingItem, city: City): { name: string; details: string } {
  const { t } = useTranslation(["events", "meteors", "eclipses", "sky", "common"]);
  const { locale } = useLocale();
  const time = formatTime(event.time, locale, city.timeZone);

  if (event.type === "meteorShower") {
    return {
      name: t("upcoming.meteorShower", { name: t(`meteors:names.${event.id}`) }),
      details: t("upcoming.details.meteorShower", {
        begin: time,
        end: formatTime(event.end, locale, city.timeZone),
        rate: event.rate,
      }),
    };
  }
  if (event.type === "conjunction") {
    const [first, second] = event.planets;
    const detailsKey = event.isMorning ? "conjunctionMorning" : "conjunctionEvening";
    return {
      name: t("conjunction", {
        first: t(`sky:planets.${first}`),
        second: t(`sky:planets.${second}`),
      }),
      details: t(`upcoming.details.${detailsKey}`, {
        time,
        direction: t(`common:directions.${getDirectionKey(event.azimuth)}`),
        separation: formatNumber(event.separation, locale, 1),
      }),
    };
  }
  if (event.type === "opposition") {
    return {
      name: t("opposition", { planet: t(`sky:planets.${event.planet}`) }),
      details: t("upcoming.details.opposition", {
        begin: time,
        end: formatTime(event.end, locale, city.timeZone),
        magnitude: formatMagnitude(event.magnitude),
      }),
    };
  }
  if (event.type === "marsOpposition") {
    return {
      name: t("marsOpposition"),
      details: t("upcoming.details.marsOpposition", {
        begin: time,
        end: formatTime(event.end, locale, city.timeZone),
        magnitude: formatMagnitude(event.magnitude),
      }),
    };
  }
  if (event.type === "fullMoon") {
    const detailsKey = event.isDaytime ? "fullMoonDaytime" : "fullMoon";
    return { name: t("fullMoon"), details: t(`upcoming.details.${detailsKey}`, { time }) };
  }
  const { type, kind, obscuration } = event;
  const detailsKey = kind === "total" ? (`${type}Total` as const) : type;
  return {
    name: type === "solar" ? t(`eclipses:solar.${kind}`) : t(`eclipses:lunar.${kind}`),
    details: t(`upcoming.details.${detailsKey}`, { time, percent: getPercent(obscuration) }),
  };
}

function CalendarLinks({ city, origin }: { city: City; origin: string }) {
  const { t } = useTranslation("events");
  const { locale } = useLocale();
  const path = `/calendar.ics?${new URLSearchParams({ city: city.id, lang: locale })}`;

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <a
          href={`${origin.replace(/^https?:/, "webcal:")}${path}`}
          className="flex h-11 items-center border border-foreground px-4 outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {t("upcoming.subscribe")}
        </a>
        <a
          href={path}
          download
          className="py-2 underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("upcoming.download")}
        </a>
      </div>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("upcoming.subscribeNote")}
      </p>
    </div>
  );
}
