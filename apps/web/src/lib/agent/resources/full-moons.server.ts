import z from "zod";

import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  getLunarDateInfo,
  LUNAR_CALENDAR,
  lunarDateSchema,
  lunarFestivalSchema,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import type { LunarEclipse, SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getMoonYear, isBlueMoon } from "@/lib/astronomy/moon-year.server";
import { FIRST_MOON_YEAR, LAST_MOON_YEAR, parseMoonYear } from "@/lib/astronomy/moon-years";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

const eclipseSchema = <Kind extends string>(kinds: [Kind, ...Kind[]]) =>
  z
    .object({
      id: z.string().describe("Same as in get_eclipses; its web page is /eclipses/{id}"),
      kind: z.enum(kinds),
      isVisibleFromCity: z.boolean().describe("At least part of it, above the horizon"),
    })
    .nullable();

function getEclipseInfo<E extends LunarEclipse | SolarEclipse>(eclipse: E | null, cityId: string) {
  if (!eclipse) return null;
  const kind: E["kind"] = eclipse.kind;
  return { id: eclipse.slug, kind, isVisibleFromCity: cityId in eclipse.cities };
}

/** 沒有指定年份時是今年，超出範圍時用最接近的 */
function resolveYear(year: string | undefined, timeZone: string): number {
  const current = Number(getLocalDate(new Date(), timeZone).slice(0, 4));
  return parseMoonYear(year) ?? Math.min(Math.max(current, FIRST_MOON_YEAR), LAST_MOON_YEAR);
}

export const fullMoons = defineResource({
  slug: "full-moons",
  toolName: "get_full_moons",
  title: "Full moons of a year",
  description: `Every full and new moon of one year from ${FIRST_MOON_YEAR} to ${LAST_MOON_YEAR}, with distance, supermoons, blue moons, the largest and smallest full moon, the eclipse on that day if any, and how close the full moon is to the Mid-Autumn Festival. Use it for lists of full moon dates, for supermoon or blue moon dates, and for when the Mid-Autumn Moon is fullest.`,
  input: commonInput.extend({
    year: z
      .string()
      .refine(
        (value) => parseMoonYear(value) !== null,
        `Expected a year from ${FIRST_MOON_YEAR} to ${LAST_MOON_YEAR}`,
      )
      .optional()
      .describe(
        `Year as YYYY, from ${FIRST_MOON_YEAR} to ${LAST_MOON_YEAR}. Defaults to the current year in the city.`,
      ),
  }),
  output: z.object({
    city: citySchema,
    year: z.number(),
    fullMoons: z.array(
      z.object({
        time: timeSchema,
        lunarDate: lunarDateSchema,
        distanceKm: z.number().describe("From the centre of Earth"),
        isLargest: z.boolean().describe("Closest to Earth in this year"),
        isSmallest: z.boolean().describe("Farthest from Earth in this year"),
        isSupermoon: z
          .boolean()
          .describe(
            "Within the closest 10% of that orbit's range of distances. Not an official astronomical term",
          ),
        isBlueMoon: z.boolean().describe("Second full moon in the same calendar month"),
        eclipse: eclipseSchema(["total", "partial", "penumbral"]).describe("Lunar eclipse"),
      }),
    ),
    newMoons: z.array(
      z.object({
        time: timeSchema,
        lunarDate: lunarDateSchema,
        festival: lunarFestivalSchema,
        eclipse: eclipseSchema(["total", "annular", "hybrid", "partial"]).describe("Solar eclipse"),
      }),
    ),
    midAutumn: z.object({
      date: z.iso.date().describe("Mid-Autumn Festival"),
      fullMoon: timeSchema.describe("The full moon closest to it"),
    }),
  }),
  path: "/moon",
  getDetailPath: ({ year, city }) => `/moon/${resolveYear(year, resolveCity(city).timeZone)}`,
  sources: [
    ASTRONOMY_ENGINE,
    LUNAR_CALENDAR,
    {
      name: "NASA: Supermoons",
      url: "https://science.nasa.gov/moon/supermoons/",
    },
  ],
  load({ city: cityId, lang, year: yearInput }) {
    const city = resolveCity(cityId);
    const year = resolveYear(yearInput, city.timeZone);
    const { fullMoons: moons, newMoons, largest, smallest, midAutumn } = getMoonYear(year, city);

    return {
      city: getCityInfo(city, lang),
      year,
      fullMoons: moons.map((moon, index) => ({
        time: moon.time.toISOString(),
        lunarDate: getLunarDateInfo(moon.lunar),
        distanceKm: round(moon.distanceKm),
        isLargest: moon === largest,
        isSmallest: moon === smallest,
        isSupermoon: moon.isSuper,
        isBlueMoon: isBlueMoon(moons, index),
        eclipse: getEclipseInfo(moon.eclipse, city.id),
      })),
      newMoons: newMoons.map(({ time, lunar, festival, eclipse }) => ({
        time: time.toISOString(),
        lunarDate: getLunarDateInfo(lunar),
        festival,
        eclipse: getEclipseInfo(eclipse, city.id),
      })),
      midAutumn: {
        date: midAutumn.date,
        fullMoon: midAutumn.fullMoon.time.toISOString(),
      },
    };
  },
});
