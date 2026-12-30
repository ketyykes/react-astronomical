import z from "zod";

import type { Locale } from "@/i18n/config";
import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  IMO_CALENDAR,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { getEclipseName } from "@/lib/agent/resources/eclipses.server";
import { getLocalEclipse } from "@/lib/astronomy/eclipse-simulation.server";
import { getUpcomingEvents, type SkyEvent } from "@/lib/astronomy/upcoming-events.server";
import { resolveCity, type City } from "@/lib/cities";
import resources from "@/locales/all.server";

function getDetails(event: SkyEvent, city: City, lang: Locale) {
  const { events, meteors, planets, sky } = resources[lang];

  if (event.type === "meteorShower") {
    return {
      name: meteors.names[event.id],
      meteorsPerHour: event.rate,
      moonlight: event.interference,
    };
  }
  if (event.type === "marsOpposition") {
    return { name: events.marsOpposition, magnitude: round(event.magnitude, 1) };
  }
  if (event.type === "opposition") {
    return {
      name: events.opposition.replace("{{planet}}", sky.planets[event.planet]),
      magnitude: round(event.magnitude, 1),
    };
  }
  if (event.type === "conjunction") {
    const [first, second] = event.planets;
    return {
      name: planets.events.names.conjunction
        .replace("{{first}}", sky.planets[first])
        .replace("{{second}}", sky.planets[second]),
      separationDegrees: event.separation,
    };
  }
  if (event.type === "moonApproach") {
    return {
      name: events.moonApproach.replace("{{planet}}", sky.planets[event.planet]),
      separationDegrees: round(event.separation, 1),
    };
  }
  if (event.type === "fullMoon") {
    return { name: events.fullMoon };
  }
  const local = getLocalEclipse(event.eclipse, city.id);
  return { name: getEclipseName(local, lang), coveredFraction: round(local.obscuration, 3) };
}

export const events = defineResource({
  slug: "events",
  toolName: "get_sky_events",
  title: "Upcoming sky events",
  description:
    "The next sky events visible from a city in one time-ordered list: eclipses, meteor showers, full moons, planet conjunctions, the Moon passing close to a planet, and Mars, Jupiter and Saturn oppositions. Use it for open questions such as what is coming up in the sky; use the eclipse, meteor shower or Moon data for details.",
  input: commonInput.extend({
    limit: z.coerce.number().int().min(1).max(20).default(5).describe("Number of events to return"),
  }),
  output: z.object({
    city: citySchema,
    events: z
      .array(
        z.object({
          id: z.string(),
          type: z
            .enum([
              "solarEclipse",
              "lunarEclipse",
              "meteorShower",
              "marsOpposition",
              "opposition",
              "conjunction",
              "fullMoon",
              "moonApproach",
            ])
            .describe(
              "opposition covers only Jupiter and Saturn; Mars is marsOpposition. moonApproach is the Moon within 3 degrees of Venus, Mars, Jupiter or Saturn, seen from the city",
            ),
          name: z.string(),
          peakTime: timeSchema.describe(
            "Moment of the event to the nearest minute, which can be outside the viewing period",
          ),
          viewFrom: timeSchema.describe("Start of the period to watch from the city"),
          viewUntil: timeSchema,
          coveredFraction: z
            .number()
            .optional()
            .describe("Eclipses only: largest covered fraction seen from the city, 0 to 1"),
          meteorsPerHour: z
            .number()
            .optional()
            .describe("Meteor showers only: expected under a dark sky"),
          moonlight: z
            .enum(["none", "mild", "severe"])
            .optional()
            .describe("Meteor showers only: interference by moonlight"),
          magnitude: z.number().optional().describe("Oppositions only: lower is brighter"),
          separationDegrees: z
            .number()
            .optional()
            .describe(
              "Conjunctions: angle between the two planets at peakTime. Moon approaches: angle from the centre of the Moon; below about 0.25 the Moon hides the planet",
            ),
        }),
      )
      .describe("In order of viewFrom, including events in progress"),
  }),
  path: "/",
  sources: [ASTRONOMY_ENGINE, IMO_CALENDAR],
  load({ city: cityId, lang, limit }) {
    const city = resolveCity(cityId);

    return {
      city: getCityInfo(city, lang),
      events: getUpcomingEvents(new Date(), city, { count: limit }).map((event) => ({
        id: event.id,
        type: event.type,
        peakTime: event.time.toISOString(),
        viewFrom: event.begin.toISOString(),
        viewUntil: event.end.toISOString(),
        ...getDetails(event, city, lang),
      })),
    };
  },
});
