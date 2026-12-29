import z from "zod";

import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  round,
  timeSchema,
  toIso,
} from "@/lib/agent/define-resource.server";
import { loadStargazing, type StargazingNight } from "@/lib/astronomy/stargazing.server";
import { resolveCity } from "@/lib/cities";

const percentSchema = z.number().describe("Total cloud cover in percent, 0 clear to 100 overcast");

const nightSchema = z.object({
  date: z.iso.date().describe("Local date on which the night begins"),
  rating: z
    .enum(["good", "mixed", "poor", "unknown"])
    .describe(
      "good: at least 2 consecutive dark hours below 30% cloud cover; poor: at 70% or more, apart from breaks shorter than 30 minutes; mixed: anything else, including less than 30 minutes of darkness left if all of it is below 70%; unknown: the dark hours are over or the forecast covers too little of them",
    ),
  isOver: z.boolean().describe("True if the dark hours of this night have already ended"),
  hasDarkness: z
    .boolean()
    .describe(
      "False if the Sun never sinks 12 degrees below the horizon; darkStart and darkEnd are then the hours around its lowest point",
    ),
  darkStart: timeSchema.describe("When the Sun sinks 12 degrees below the horizon"),
  darkEnd: timeSchema.describe("When the Sun rises back to that level"),
  bestWindow: z
    .object({
      start: timeSchema,
      end: timeSchema,
      averageCloudPercent: percentSchema,
      hasBrightMoon: z
        .boolean()
        .describe(
          "True if the Moon is up and more than half lit during the window: fine for the Moon and planets, not for the Milky Way and faint stars",
        ),
    })
    .nullable()
    .describe(
      "Clearest period among the dark hours still to come, leaving out any at 70% cloud cover or more; null if poor or unknown",
    ),
  lowestCloudPercent: z
    .number()
    .nullable()
    .describe(
      "Lowest hourly cloud cover in the dark hours still to come, rounded down; if poor, breaks shorter than 30 minutes are not counted",
    ),
  forecastEnd: timeSchema
    .nullable()
    .describe("When the hourly forecast ends, if it covers only part of the dark hours"),
  moonIlluminationFraction: z.number().describe("Lit fraction of the disc, 0 to 1"),
  hours: z
    .array(
      z.object({
        time: timeSchema,
        cloudPercent: percentSchema
          .nullable()
          .describe("Null if the forecast does not cover this hour; that does not mean clear"),
        isDark: z.boolean(),
        isMoonUp: z.boolean(),
      }),
    )
    .describe("Every full hour from sunset to sunrise"),
});

function toNight(night: StargazingNight): z.input<typeof nightSchema> {
  const { window, minCloud } = night;
  return {
    date: night.date,
    rating: night.rating,
    isOver: night.isOver,
    hasDarkness: night.hasDarkness,
    darkStart: night.dark.start.toISOString(),
    darkEnd: night.dark.end.toISOString(),
    bestWindow: window && {
      start: window.start.toISOString(),
      end: window.end.toISOString(),
      averageCloudPercent: round(window.cloud),
      hasBrightMoon: night.isMoonlit,
    },
    lowestCloudPercent: minCloud === null ? null : Math.floor(minCloud),
    forecastEnd: toIso(night.forecastEnd),
    moonIlluminationFraction: round(night.moonIllumination, 3),
    hours: night.hours.map(({ time, cloud, isDark, isMoonUp }) => ({
      time: time.toISOString(),
      cloudPercent: cloud === null ? null : round(cloud),
      isDark,
      isMoonUp,
    })),
  };
}

export const stargazing = defineResource({
  slug: "stargazing",
  toolName: "get_stargazing_forecast",
  title: "Stargazing forecast",
  description:
    "Whether tonight and the next two nights are good for stargazing in a city, from the hourly cloud forecast: a rating, the clearest period, dark hours, moonlight and cloud cover for every hour from sunset to sunrise. Use it for whether clouds will spoil a night or an event in the next two to three days. Only cloud cover is rated: light pollution, haze and transparency are not included. The forecast is based on data from MET Norway (https://creativecommons.org/licenses/by/4.0/); the ratings are made by this site and are not endorsed by MET Norway.",
  input: commonInput,
  output: z.object({
    city: citySchema,
    updatedAt: timeSchema.describe("When MET Norway last updated the forecast"),
    nights: z.array(nightSchema).describe("Tonight, or the night in progress, and the next two"),
  }),
  path: "/stargazing",
  sources: [
    {
      name: "MET Norway Locationforecast (CC BY 4.0, cloud cover only, rounded)",
      url: "https://api.met.no/weatherapi/locationforecast/2.0/documentation",
    },
    ASTRONOMY_ENGINE,
  ],
  async load({ city: cityId, lang }) {
    const city = resolveCity(cityId);
    const { updatedAt, nights } = await loadStargazing(new Date(), city);
    if (!updatedAt) {
      return null;
    }
    return {
      city: getCityInfo(city, lang),
      updatedAt: updatedAt.toISOString(),
      nights: nights.map(toNight),
    };
  },
});
