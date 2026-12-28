import z from "zod";

import { commonInput, defineResource, round, timeSchema } from "@/lib/agent/define-resource.server";
import { KM_PER_AU } from "@/lib/astronomy/constants";
import {
  FIRST_DATE,
  getPlanetPositions,
  isSelectableDate,
  LAST_DATE,
} from "@/lib/astronomy/solar-system";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import resources from "@/locales";

const planetSchema = z.object({
  id: z.string(),
  name: z.string(),
  heliocentricLongitudeDegrees: z
    .number()
    .describe(
      "Ecliptic longitude as seen from the Sun, 0 to 360, measured from the J2000 equinox (not the equinox of date)",
    ),
  distanceFromSunKm: z.number(),
  distanceFromEarthKm: z.number().optional().describe("Omitted for Earth"),
  lightTimeSeconds: z
    .number()
    .optional()
    .describe("How long light takes to travel from the planet to Earth; omitted for Earth"),
});

export const solarSystem = defineResource({
  slug: "solar-system",
  toolName: "get_solar_system",
  title: "Solar system map",
  description:
    "Where the eight planets are around the Sun on a date from 1900 to 2100, and how far each one is from the Sun and from Earth. Use it for planet distances, which planet is closest to Earth, or whether planets are on the same side of the Sun. For what can be seen in the sky, use get_planets instead. Positions are approximate: directions are within 0.5 degrees and distances within 1%.",
  input: commonInput.extend({
    // 日期無效時要回報錯誤，不可默默改用今天。不直接用 z.iso.date()：它會在工具描述裡附上很長的正規表示式
    date: z
      .string()
      .refine(isSelectableDate, `Expected YYYY-MM-DD from ${FIRST_DATE} to ${LAST_DATE}`)
      .meta({ format: "date" })
      .optional()
      .describe(
        `Date as YYYY-MM-DD, from ${FIRST_DATE} to ${LAST_DATE}. Positions are for 12:00 UTC. Defaults to today in the city; otherwise the data is the same for every city.`,
      ),
  }),
  output: z.object({
    date: z.iso.date(),
    time: timeSchema.describe("Moment of the positions, 12:00 UTC on the date"),
    nearestToEarth: z.string().describe("Id of the planet closest to Earth on this date"),
    farthestFromEarth: z.string().describe("Id of the planet farthest from Earth on this date"),
    planets: z
      .array(planetSchema)
      .describe(
        "In order from the Sun. Distances are straight lines at this moment, without light-time correction",
      ),
  }),
  path: "/solar-system",
  sources: [
    {
      name: "NASA JPL Approximate Positions of the Planets",
      url: "https://ssd.jpl.nasa.gov/planets/approx_pos.html",
    },
  ],
  load({ city, lang, date = getLocalDate(new Date(), resolveCity(city).timeZone) }) {
    const time = new Date(`${date}T12:00:00Z`);
    const { names } = resources[lang]["solar-system"];
    const positions = getPlanetPositions(time);
    const byDistance = positions
      .filter(({ id }) => id !== "earth")
      .sort((a, b) => a.earthDistanceAu - b.earthDistanceAu);

    return {
      date,
      time: time.toISOString(),
      nearestToEarth: byDistance[0].id,
      farthestFromEarth: byDistance.at(-1)!.id,
      planets: positions.map((planet) => {
        const base = {
          id: planet.id,
          name: names[planet.id],
          heliocentricLongitudeDegrees: round(planet.longitude, 2),
          distanceFromSunKm: round(planet.sunDistanceAu * KM_PER_AU),
        };
        if (planet.id === "earth") {
          return base;
        }
        return {
          ...base,
          distanceFromEarthKm: round(planet.earthDistanceAu * KM_PER_AU),
          lightTimeSeconds: round(planet.lightTimeSeconds),
        };
      }),
    };
  },
});
