import z from "zod";

import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  moonPhaseSchema,
  round,
  toIso,
} from "@/lib/agent/define-resource.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales";

const time = z.iso.datetime().nullable();

export const tonight = defineResource({
  slug: "tonight",
  toolName: "get_tonight_sky",
  title: "Tonight's sky",
  description:
    "Sunset, sunrise, full darkness, the Moon and the naked-eye planets for the current or coming night in a city. Use it to answer what is visible tonight, when it gets dark, or when to look for a planet. Weather is not included.",
  input: commonInput,
  output: z.object({
    city: citySchema,
    sunset: time,
    astronomicalDuskEnd: time.describe(
      "When the sky becomes fully dark (Sun 18 degrees below the horizon); null if that does not happen",
    ),
    astronomicalDawnStart: time.describe("When full darkness ends; null if there is none"),
    sunrise: time.describe("Sunrise that ends this night"),
    moon: z.object({
      phase: moonPhaseSchema,
      phaseName: z.string(),
      illuminationFraction: z.number().describe("Lit fraction of the disc, 0 to 1"),
      moonrise: time.describe("Null if the Moon does not rise within the 24 hours from local noon"),
      moonset: time.describe("Null if the Moon does not set within the 24 hours from local noon"),
    }),
    visiblePlanets: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          bestTime: z.iso.datetime().describe("When the planet is highest in a dark sky"),
          altitudeDegrees: z.number().describe("Height above the horizon at bestTime"),
          azimuthDegrees: z.number().describe("Direction at bestTime: 0 north, 90 east"),
          magnitude: z.number().describe("Apparent magnitude; lower is brighter"),
        }),
      )
      .describe("Planets that climb at least 10 degrees above the horizon in a dark sky"),
  }),
  path: "/",
  sources: [ASTRONOMY_ENGINE],
  load({ city: cityId, lang }) {
    const city = resolveCity(cityId);
    const { moon, planets, ...sun } = getTonight(new Date(), city);
    const { sky } = resources[lang];

    return {
      city: getCityInfo(city, lang),
      sunset: toIso(sun.sunset),
      astronomicalDuskEnd: toIso(sun.duskEnd),
      astronomicalDawnStart: toIso(sun.dawnStart),
      sunrise: toIso(sun.sunrise),
      moon: {
        phase: moon.phase,
        phaseName: sky.moonPhases[moon.phase],
        illuminationFraction: round(moon.illumination, 3),
        moonrise: toIso(moon.moonrise),
        moonset: toIso(moon.moonset),
      },
      visiblePlanets: planets.map((planet) => ({
        id: planet.id,
        name: sky.planets[planet.id],
        bestTime: planet.bestTime.toISOString(),
        altitudeDegrees: round(planet.altitude, 1),
        azimuthDegrees: round(planet.azimuth, 1),
        magnitude: round(planet.magnitude, 1),
      })),
    };
  },
});
