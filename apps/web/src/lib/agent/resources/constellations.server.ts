import z from "zod";

import type { Locale } from "@/i18n/config";
import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  constellationSchema,
  defineResource,
  getCityInfo,
  HYG_CATALOG,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import {
  getConstellationChart,
  getNearbyConstellations,
} from "@/lib/astronomy/constellation-chart.server";
import { CONSTELLATION_IDS } from "@/lib/astronomy/constellation-ids";
import {
  type Constellation,
  CONSTELLATIONS,
  type ConstellationVisibility,
  getConstellationVisibilities,
} from "@/lib/astronomy/constellations.server";
import { getAfternoon } from "@/lib/astronomy/tonight.server";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";
import { getStarName } from "@/locales/star-names.server";

const starSchema = z.object({
  name: z.string(),
  designation: z.string().describe("Greek letter, Flamsteed number or Latin letter"),
  magnitude: z.number().describe("Apparent magnitude; lower is brighter"),
  distanceLightYears: z.number().nullable().describe("Null if too far away to measure reliably"),
});

const summarySchema = z.object({
  ...constellationSchema.shape,
  latinName: z.string(),
  visibility: z
    .enum(["visible", "partial", "hidden"])
    .describe(
      "Over the whole year from this city. visible: its center climbs at least 10 degrees above the horizon; partial: only the stars in visibleStars do; hidden: none of its bright stars do",
    ),
  maxAltitudeDegrees: z
    .number()
    .describe(
      "Highest its center gets over the whole year, not tonight; negative if always below the horizon",
    ),
  direction: z.enum(["north", "south"]).describe("Which way to look when its center is highest"),
  visibleStars: z
    .array(z.string())
    .optional()
    .describe("Partial only, brightest first. bestMonths and tonight are for the first one"),
  bestMonths: z
    .array(z.number())
    .describe(
      "Months (1 to 12) when it is near its highest around 9 p.m., in order, may wrap past December; empty if hidden",
    ),
  tonight: z
    .object({
      bestTime: timeSchema.describe(
        "When it is highest during the night: its center, or the first of visibleStars if partial",
      ),
      altitudeDegrees: z.number(),
      azimuthDegrees: z.number().describe("0 north, 90 east"),
    })
    .nullable()
    .describe(
      "Highest position during the night of date (tonight by default) while the Sun is at least 12 degrees below the horizon; null if it stays below 10 degrees all night",
    ),
});

const detailShape = {
  stars: z.array(starSchema).optional().describe("Only with id: its bright stars, brightest first"),
  neighbors: z
    .array(constellationSchema)
    .optional()
    .describe("Only with id: nearby constellations shown on its chart, most prominent first"),
  areaSquareDegrees: z.number().optional().describe("Only with id"),
  visibleLatitudes: z
    .object({ south: z.number(), north: z.number() })
    .optional()
    .describe("Only with id: latitudes where visibility is visible; south is negative"),
};

type Summary = z.input<typeof summarySchema>;

function toSummary(
  constellation: Constellation,
  { status, culmination, visibleStarIds, bestMonths, tonight }: ConstellationVisibility,
  lang: Locale,
): Summary {
  const { id, latinName, stars } = constellation;
  const summary: Summary = {
    id,
    name: resources[lang].constellations.names[id],
    latinName,
    visibility: status,
    maxAltitudeDegrees: round(culmination.altitude, 1),
    direction: culmination.azimuth === 0 ? "north" : "south",
    bestMonths,
    tonight: tonight && {
      bestTime: tonight.bestTime.toISOString(),
      altitudeDegrees: round(tonight.altitude, 1),
      azimuthDegrees: round(tonight.azimuth, 1),
    },
  };
  if (status === "partial") {
    summary.visibleStars = stars
      .filter((star) => visibleStarIds.includes(star.id))
      .map((star) => getStarName(star, id, lang));
  }
  return summary;
}

function getDetails(
  { id, stars, areaSquareDegrees }: Constellation,
  { visibleLatitudes: { south, north } }: ConstellationVisibility,
  lang: Locale,
) {
  return {
    stars: stars.map((star) => ({
      name: getStarName(star, id, lang),
      designation: star.designation,
      magnitude: star.magnitude,
      distanceLightYears: star.distanceLightYears && round(star.distanceLightYears, 1),
    })),
    neighbors: getNearbyConstellations(getConstellationChart(id)).map((neighbor) => ({
      id: neighbor.id,
      name: resources[lang].constellations.names[neighbor.id],
    })),
    areaSquareDegrees: round(areaSquareDegrees),
    visibleLatitudes: { south: round(south, 1), north: round(north, 1) },
  };
}

export const constellations = defineResource({
  slug: "constellations",
  toolName: "get_constellations",
  title: "Constellations",
  description:
    "Whether and when each of the 88 constellations can be seen from a city: the best months, and when and where it is highest tonight or on any night from 1900 to 2100. Use it for when or where to look for a constellation, which ones are up on a night, or why one cannot be seen from a place. Pass id for a single constellation; this also returns its bright stars and neighbors. These are the astronomical constellations, not astrology signs. For the constellation the Sun was in on a birthday, use get_birthday_sky instead.",
  input: commonInput.extend({
    date: z
      .string()
      .refine(isSelectableDate, `Expected YYYY-MM-DD from ${FIRST_DATE} to ${LAST_DATE}`)
      .meta({ format: "date" })
      .optional()
      .describe(
        `Local date as YYYY-MM-DD, from ${FIRST_DATE} to ${LAST_DATE}; the tonight field then describes the night that starts on this date. Defaults to tonight in the city.`,
      ),
    id: z
      .enum(CONSTELLATION_IDS)
      .optional()
      .describe(
        "IAU abbreviation in lowercase, such as ori for Orion or uma for Ursa Major. Leave it out for a summary of all 88",
      ),
  }),
  output: z.object({
    city: citySchema,
    constellations: z
      .array(summarySchema.extend(detailShape))
      .describe("In order of Latin name; a single item when id is given"),
  }),
  path: "/constellations",
  // 單一星座頁只寫今晚；指定日期時引用列表頁，那裡有同一晚的時刻
  getDetailPath({ id, date }) {
    return id && date === undefined ? `/constellations/${id}` : undefined;
  },
  sources: [
    {
      name: "d3-celestial (BSD-3-Clause)",
      url: "https://github.com/ofrohn/d3-celestial",
    },
    HYG_CATALOG,
    ASTRONOMY_ENGINE,
  ],
  load({ city: cityId, lang, id, date }) {
    const city = resolveCity(cityId);
    const visibilities = getConstellationVisibilities(
      date === undefined ? new Date() : getAfternoon(date, city),
      city,
    );
    const items = CONSTELLATIONS.map((constellation, index) => ({
      constellation,
      visibility: visibilities[index],
    }));

    return {
      city: getCityInfo(city, lang),
      constellations: items
        .filter(({ constellation }) => !id || constellation.id === id)
        .map(({ constellation, visibility }) => {
          const summary = toSummary(constellation, visibility, lang);
          return id ? { ...summary, ...getDetails(constellation, visibility, lang) } : summary;
        }),
    };
  },
});
