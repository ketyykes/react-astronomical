import z from "zod";

import type { Locale } from "@/i18n/config";
import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  constellationSchema,
  defineResource,
  getCityInfo,
  moonSideSchema,
  round,
  timeSchema,
  toIso,
} from "@/lib/agent/define-resource.server";
import { getTonightDate } from "@/lib/astronomy/moon.server";
import { getNextApproaches } from "@/lib/astronomy/next-approaches.server";
import {
  getUpcomingPlanetEvents,
  type UpcomingPlanetEvent,
} from "@/lib/astronomy/planet-events.server";
import { getPlanetParades } from "@/lib/astronomy/planet-parades.server";
import { getPlanetSeasons, type SeasonSession } from "@/lib/astronomy/planet-seasons.server";
import { getPlanetNight, type PlanetNight } from "@/lib/astronomy/planets.server";
import { getAfternoon } from "@/lib/astronomy/tonight.server";
import { addDays, FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { roundToMinute } from "@/lib/format-time";
import resources from "@/locales/all.server";

type ConstellationKey = keyof (typeof resources)["zh-TW"]["planets"]["constellations"];

const time = timeSchema.nullable();
const equipmentSchema = z
  .enum(["nakedEye", "binoculars"])
  .describe(
    "Minimum equipment: naked eye, or binoculars under a dark sky for Uranus and Neptune. NASA recommends a telescope for Uranus and says Neptune requires one",
  );

const hiddenReasonSchema = z
  .enum(["nearSun", "noDarkness", "belowHorizon", "tooLow", "tooBrief"])
  .describe(
    "Why it cannot be seen: nearSun (too close to the Sun), noDarkness (the sky never gets dark enough), belowHorizon (below the horizon while dark), tooLow (never 10 degrees above the horizon while dark) or tooBrief (at least 10 degrees above the horizon for less than 5 minutes while dark)",
  );

// 看得到時才有的位置欄位
const position = {
  bestTime: timeSchema
    .optional()
    .describe("Only if visible: when to look; altitude and azimuth are for this time"),
  altitudeDegrees: z.number().optional().describe("Height above the horizon at bestTime"),
  azimuthDegrees: z.number().optional().describe("Direction at bestTime: 0 north, 90 east"),
};

const period = {
  visibleFrom: timeSchema.optional().describe("Start of the visible window"),
  visibleUntil: timeSchema.optional().describe("End of the visible window"),
  period: z
    .enum(["evening", "midnight", "allNight", "morning"])
    .optional()
    .describe(
      "Part of the night of the visible window: allNight covers at least 80% of the dark hours; midnight rises after dark, sets before dawn and spans the middle of the night; otherwise evening or morning by which half of the night the window is centered in",
    ),
};

const planetSchema = z.object({
  id: z.string(),
  name: z.string(),
  equipment: equipmentSchema,
  isVisible: z.boolean().describe("Whether it can be seen from the city this night"),
  reason: hiddenReasonSchema.optional(),
  ...period,
  ...position,
  magnitude: z
    .number()
    .optional()
    .describe("Only if visible: apparent magnitude; lower is brighter"),
  constellation: constellationSchema.optional().describe("Only if visible"),
});

const eventSchema = z.object({
  type: z
    .enum(["opposition", "elongation", "conjunction"])
    .describe(
      "opposition: opposite the Sun; elongation: Mercury or Venus farthest from the Sun; conjunction: two planets close together",
    ),
  name: z.string(),
  planets: z.array(z.string()).describe("Planet ids; two for a conjunction"),
  equipment: equipmentSchema,
  peakTime: timeSchema.describe("Exact moment of the event, which can be outside the viewing time"),
  viewTime: timeSchema.describe(
    "When to watch from the city, or peakTime if it cannot be seen; sorting order. For an opposition this is the start of the visible window; see localView.bestTime for the best moment",
  ),
  separationDegrees: z
    .number()
    .optional()
    .describe(
      "Conjunctions only: angle between the two planets at closest approach (peakTime), not at the viewing time",
    ),
  direction: z
    .enum(["east", "west"])
    .optional()
    .describe("Elongations only: east is seen in the evening, west in the morning"),
  sunSeparationDegrees: z
    .number()
    .optional()
    .describe("Elongations only: angle from the Sun at peakTime"),
  localView: z
    .object({
      isVisible: z.boolean(),
      reason: hiddenReasonSchema
        .optional()
        .describe(
          "Why it cannot be seen. For a conjunction with nearSun, never search for it with binoculars or a telescope: seeing the Sun through them causes serious eye damage",
        ),
      ...period,
      ...position,
      magnitude: z.number().optional().describe("Visible oppositions only: lower is brighter"),
    })
    .describe("For a conjunction, altitude and azimuth are those of the lower of the two planets"),
});

function toPlanet(planet: PlanetNight["planets"][number], lang: Locale) {
  const { names, constellations } = resources[lang].planets;
  const { id, equipment } = planet;
  const base = { id, name: names[id], equipment };

  if (!planet.isVisible) {
    return { ...base, isVisible: false, reason: planet.reason };
  }
  return {
    ...base,
    isVisible: true,
    visibleFrom: planet.start.toISOString(),
    visibleUntil: planet.end.toISOString(),
    period: planet.period,
    bestTime: planet.bestTime.toISOString(),
    altitudeDegrees: round(planet.altitude, 1),
    azimuthDegrees: round(planet.azimuth, 1),
    magnitude: round(planet.magnitude, 1),
    constellation: {
      id: planet.constellation,
      name: constellations[planet.constellation as ConstellationKey],
    },
  };
}

function getLocalView({ view }: UpcomingPlanetEvent): z.input<typeof eventSchema>["localView"] {
  if (!view.isVisible) {
    return { isVisible: false, reason: view.reason };
  }
  const localView = {
    isVisible: true,
    bestTime: view.bestTime.toISOString(),
    altitudeDegrees: round(view.altitude, 1),
    azimuthDegrees: round(view.azimuth, 1),
  };
  // 只有衝有整段可見時段與亮度
  if (!("period" in view)) {
    return localView;
  }
  return {
    ...localView,
    visibleFrom: view.start.toISOString(),
    visibleUntil: view.end.toISOString(),
    period: view.period,
    magnitude: round(view.magnitude, 1),
  };
}

function toEvent(event: UpcomingPlanetEvent, lang: Locale): z.input<typeof eventSchema> {
  const { names, events } = resources[lang].planets;
  const planets = event.type === "conjunction" ? event.planets : [event.planet];
  const base = {
    type: event.type,
    planets,
    equipment: event.type === "opposition" ? event.view.equipment : "nakedEye",
    peakTime: event.time.toISOString(),
    viewTime: event.date.toISOString(),
    localView: getLocalView(event),
  } as const;

  if (event.type === "conjunction") {
    const [first, second] = event.planets;
    return {
      ...base,
      name: events.names.conjunction
        .replace("{{first}}", names[first])
        .replace("{{second}}", names[second]),
      separationDegrees: event.separation,
    };
  }
  if (event.type === "elongation") {
    return {
      ...base,
      name: events.names.elongation[event.direction].replace("{{planet}}", names[event.planet]),
      direction: event.direction,
      sunSeparationDegrees: event.separation,
    };
  }
  return { ...base, name: events.names.opposition.replace("{{planet}}", names[event.planet]) };
}

const ALIGNMENT_COUNT = 4;
/** 和各行星的時段一樣取整到分 */
const toRoundedIso = (time: string) => new Date(roundToMinute(Date.parse(time))).toISOString();

export const planets = defineResource({
  slug: "planets",
  toolName: "get_planets",
  title: "Planets",
  description:
    "Which of the seven planets can be seen from a city during the current or coming night, or any night from 1900 to 2100, with when and where to look, plus planet oppositions, greatest elongations and conjunctions in the next 12 months, the next nights when the Moon passes close to a planet, the next planetary alignments (planet parades), and the months in which each naked-eye planet can be seen. A planet counts as visible when it is at least 10 degrees above the horizon for at least 5 minutes with the Sun at least 6 degrees below it; Uranus and Neptune need a fully dark sky (Sun 18 degrees below) and at least binoculars. Elongations and conjunctions have no minimum time. Weather is not included.",
  input: commonInput.extend({
    date: z
      .string()
      .refine(isSelectableDate, `Expected YYYY-MM-DD from ${FIRST_DATE} to ${LAST_DATE}`)
      .meta({ format: "date" })
      .optional()
      .describe(
        `Local date as YYYY-MM-DD, from ${FIRST_DATE} to ${LAST_DATE}; the night that starts on it is returned. Defaults to tonight in the city. Events always start now.`,
      ),
  }),
  output: z.object({
    city: citySchema,
    sunset: time,
    darkStart: time.describe(
      "When the Sun is 6 degrees below the horizon and naked-eye planets count as visible; null if that does not happen",
    ),
    darkEnd: time.describe("When the Sun rises back to 6 degrees below the horizon"),
    astronomicalDuskEnd: time.describe(
      "When the sky becomes fully dark (Sun 18 degrees below the horizon); null if that does not happen",
    ),
    astronomicalDawnStart: time.describe("When full darkness ends; null if there is none"),
    sunrise: time.describe("Sunrise that ends this night"),
    planets: z.array(planetSchema).describe("All seven planets, from Mercury to Neptune"),
    moonApproaches: z
      .array(
        z.object({
          planet: z.enum(["mercury", "venus", "mars", "jupiter", "saturn"]),
          name: z.string(),
          date: z.iso.date().describe("The night that starts on this local date"),
          time: timeSchema.describe("Closest while both can be seen that night"),
          separationDegrees: z.number().describe("From the center of the Moon, seen from the city"),
          side: moonSideSchema.nullable(),
          moonIlluminationFraction: z.number(),
          isHiddenByMoon: z.boolean().describe("The Moon covers the planet at that time"),
        }),
      )
      .describe("Next six times the Moon passes within 8 degrees of a naked-eye planet"),
    alignments: z
      .array(
        z.object({
          session: z.enum(["evening", "morning"]),
          start: z.iso.date().describe("First local date; for mornings, the day of that morning"),
          end: z.iso.date(),
          planets: z.array(z.enum(["mercury", "venus", "mars", "jupiter", "saturn"])),
          longestStart: timeSchema.describe("Start of the longest time they are all up at once"),
          longestEnd: timeSchema,
        }),
      )
      .describe(
        "Current and next periods, up to the end of 2035, when four or more naked-eye planets are at least 10 degrees up at the same time for at least 5 minutes in a dark enough sky (a planet parade). Back-to-back periods differ in which planets are up. Empty if there are none",
      ),
    allFivePlanets: z
      .object({
        session: z.enum(["evening", "morning"]),
        date: z.iso.date().describe("Local date; for mornings, the day of that morning"),
        start: timeSchema,
        end: timeSchema,
      })
      .nullable()
      .describe(
        "Next best chance to see all five naked-eye planets at least 10 degrees up at the same time, often for only a few minutes, so not part of alignments; null if there is none before the end of 2035",
      ),
    visibleSeasons: z
      .array(
        z.object({
          planet: z.enum(["mercury", "venus", "mars", "jupiter", "saturn"]),
          name: z.string(),
          session: z
            .enum(["beforeMidnight", "afterMidnight"])
            .describe("Part of the night, split at local midnight; a planet up all night has both"),
          start: z.iso
            .date()
            .describe("First local date; for afterMidnight, the day of that morning"),
          end: z.iso.date(),
          startsEarlier: z.boolean().describe("It could already be seen the night before start"),
          endsLater: z.boolean().describe("It can still be seen the night after end"),
        }),
      )
      .describe(
        "When each naked-eye planet can be seen over the next 12 months, by the same rule as planets. A planet missing from the list has no night with 5 minutes or more at least 10 degrees up in a dark enough sky. Data end on 2035-12-31, so nothing is known after that",
      ),
    events: z.array(eventSchema).describe("Next 12 months, in order of viewTime"),
  }),
  path: "/planets",
  sources: [ASTRONOMY_ENGINE],
  load({ city: cityId, lang, date }) {
    const city = resolveCity(cityId);
    const now = new Date();
    const { parades, complete } = getPlanetParades(now, city, ALIGNMENT_COUNT);
    const night = getPlanetNight(date === undefined ? now : getAfternoon(date, city), city);

    return {
      city: getCityInfo(city, lang),
      sunset: toIso(night.sunset),
      darkStart: toIso(night.darkStart),
      darkEnd: toIso(night.darkEnd),
      astronomicalDuskEnd: toIso(night.duskEnd),
      astronomicalDawnStart: toIso(night.dawnStart),
      sunrise: toIso(night.sunrise),
      planets: night.planets.map((planet) => toPlanet(planet, lang)),
      moonApproaches: getNextApproaches(now, city).map((approach) => ({
        planet: approach.planet,
        name: resources[lang].planets.names[approach.planet],
        date: approach.date,
        time: approach.time.toISOString(),
        separationDegrees: round(approach.separation, 1),
        side: approach.side,
        moonIlluminationFraction: round(approach.illumination, 3),
        isHiddenByMoon: approach.side === null,
      })),
      alignments: parades.flatMap(({ session, segments }) =>
        segments.map(({ start, end, planets, best }) => ({
          session,
          start,
          end,
          planets,
          longestStart: toRoundedIso(best.start),
          longestEnd: toRoundedIso(best.end),
        })),
      ),
      allFivePlanets: complete && {
        session: complete.session,
        date: complete.date,
        start: toRoundedIso(complete.start),
        end: toRoundedIso(complete.end),
      },
      visibleSeasons: (getPlanetSeasons(getTonightDate(now, city), city)?.planets ?? []).flatMap(
        ({ id, beforeMidnight, afterMidnight }) =>
          Object.entries({ beforeMidnight, afterMidnight }).flatMap(([session, spans]) =>
            spans.map(({ first, last, hasStarted, continues }) => ({
              planet: id,
              name: resources[lang].planets.names[id],
              session: session as SeasonSession,
              start: session === "afterMidnight" ? addDays(first, 1) : first,
              end: session === "afterMidnight" ? addDays(last, 1) : last,
              startsEarlier: hasStarted,
              endsLater: continues,
            })),
          ),
      ),
      events: getUpcomingPlanetEvents(now, city).map((event) => toEvent(event, lang)),
    };
  },
});
