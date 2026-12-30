import z from "zod";

import {
  ASTRONOMY_ENGINE,
  commonInput,
  defineResource,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { getAuroraForecast, KP_URL } from "@/lib/aurora/aurora-forecast.server";
import { getPlaceClimate, STORM_DAYS } from "@/lib/aurora/climate.server";
import { KP_STATUSES, type KpPeriod, STORM_SCALES } from "@/lib/aurora/kp-forecast.server";
import type { AuroraNight } from "@/lib/aurora/nights.server";
import { AURORA_PLACES, resolveAuroraPlace } from "@/lib/aurora/places";
import { getNeededKp } from "@/lib/aurora/reach";
import { toLocalIso } from "@/lib/format-time";
import resources from "@/locales/all.server";

const DEFAULT_PLACE = AURORA_PLACES[0].id;

const kpSchema = z.number().describe("Planetary K index, 0 (quiet) to 9 (extreme storm)");
const stormScaleSchema = z
  .enum(STORM_SCALES)
  .nullable()
  .describe("NOAA geomagnetic storm scale, G1 minor to G5 extreme; null below storm level");

const periodSchema = z.object({
  start: timeSchema,
  end: timeSchema,
  kp: kpSchema,
  stormScale: stormScaleSchema,
  status: z
    .enum(KP_STATUSES)
    .describe(
      "observed (measured), estimated (today, including hours still to come) or predicted (later days)",
    ),
});

const estimateSchema = z.object({ time: timeSchema, kp: kpSchema, stormScale: stormScaleSchema });

const kpSourceSchema = z
  .enum(["forecast", "nowcast", "warning"])
  .describe("Where the value comes from: NOAA's 3-day forecast, its live estimate or a warning");

const moonSchema = z.object({
  illuminationFraction: z.number().describe("Lit fraction of the disc, 0 to 1"),
  aboveHorizon: z
    .enum(["all", "part", "none"])
    .describe("How much of the dark period the Moon is up; moonlight washes out faint aurora"),
});

export const aurora = defineResource({
  slug: "aurora",
  toolName: "get_aurora_forecast",
  title: "Aurora forecast",
  description: `Northern and southern lights forecast for one of ${AURORA_PLACES.length} popular aurora destinations: the chance of seeing an aurora on each of the next three nights with darkness, Kp, cloud cover and moonlight; the live and 3-day Kp index with NOAA warnings in effect; the aurora probability from the OVATION model; a 27-day Kp outlook; and the season, best months and Kp needed for planning a trip. Use it for whether an aurora may be visible at a destination tonight, when to go, or how active the geomagnetic field is. Taiwan is too far south to see the aurora. Compiled by this site from NOAA Space Weather Prediction Center and other public data; the chances are this site's own judgment, not an official forecast. A null section means that its source is unavailable, not that activity is low.`,
  input: z.strictObject({
    place: z
      .enum(AURORA_PLACES.map(({ id }) => id))
      .default(DEFAULT_PLACE)
      .describe(
        "Aurora destination. The probability, nights and local times are for this place; Kp values are the same worldwide. Only these places are supported.",
      ),
    lang: commonInput.shape.lang,
  }),
  output: z.object({
    place: z.object({
      id: z.string(),
      name: z.string(),
      timeZone: z.string().describe("IANA time zone; times are already given in it"),
      latitude: z.number(),
      longitude: z.number(),
      geomagneticLatitude: z.number().describe("Corrected geomagnetic latitude in degrees"),
      neededKp: z
        .object({ low: z.number(), fair: z.number(), good: z.number() })
        .describe(
          "Lowest whole-number Kp for each level of chance under clear skies; based on averages",
        ),
    }),
    activity: z
      .object({
        now: estimateSchema
          .nullable()
          .describe(
            "Highest of NOAA's estimates over the past hour, which are updated every minute",
          ),
        recentPeak: estimateSchema.nullable().describe("Highest estimate in the past 6 hours"),
        warnings: z
          .array(
            z.object({
              kp: kpSchema,
              stormScale: stormScaleSchema,
              from: timeSchema,
              until: timeSchema,
            }),
          )
          .nullable()
          .describe("NOAA warnings that have not ended, each for a Kp level that is expected"),
      })
      .describe("Live geomagnetic activity worldwide"),
    geomagnetic: z
      .object({
        updatedAt: timeSchema.describe("When the forecast was retrieved from the source"),
        current: periodSchema
          .nullable()
          .describe("The 3-hour period in progress, or the latest observed one if it is missing"),
        peak: periodSchema.nullable().describe("Highest Kp from now to the end of the forecast"),
        periods: z
          .array(periodSchema)
          .describe("3-hour periods in time order, from now to about 3 days ahead"),
      })
      .nullable()
      .describe("Global geomagnetic activity; null if the source is unavailable"),
    probability: z
      .object({
        observedAt: timeSchema.describe("Time of the solar wind measurements behind the model"),
        forecastFor: timeSchema.describe(
          "Time the probability applies to, about an hour after observedAt; it says nothing about later nights",
        ),
        overheadPercent: z
          .number()
          .describe("Probability of aurora directly overhead, 0 to 100, ignoring daylight"),
        polewardPercent: z
          .number()
          .describe(
            "Highest probability from overhead to 5 degrees of latitude toward the pole, 0 to 100; aurora there can be seen low in the sky",
          ),
      })
      .nullable()
      .describe("Model output for the coming hour; null if the source is unavailable or outdated"),
    nights: z
      .array(
        z.object({
          date: z.iso
            .date()
            .describe(
              "Local date the night belongs to, counted from noon; darkStart may fall after midnight, on the following date. Use darkStart and darkEnd for the actual times",
            ),
          darkness: z
            .enum(["night", "allDay", "none"])
            .describe(
              "night: dark from darkStart to darkEnd; allDay: dark even at noon; none: never dark enough to see an aurora",
            ),
          darkStart: timeSchema
            .nullable()
            .describe("When the Sun sinks 12 degrees below the horizon; null unless night"),
          darkEnd: timeSchema
            .nullable()
            .describe("When the Sun rises back to that level; null unless night"),
          kp: z
            .object({
              max: kpSchema,
              stormScale: stormScaleSchema,
              isPartial: z
                .boolean()
                .describe("True if the forecast covers only part of the remaining dark period"),
              source: kpSourceSchema,
            })
            .nullable()
            .describe(
              "Highest expected Kp in what remains of the dark period; null if it never gets dark, the forecast does not reach this night or the source is unavailable",
            ),
          chance: z
            .enum(["good", "fair", "low", "slim", "cloudy", "unknown", "none"])
            .describe(
              "This site's judgment from Kp and cloud cover compared hour by hour: good (oval overhead, Kp 3 or more and clear for at least 2 hours, not on the strength of a warning alone), fair, low (faint, or only if bright and low in the sky), slim (oval too far away), cloudy (hidden by clouds), unknown (Kp or clouds forecast for less than half of the dark period) or none (never dark)",
            ),
          best: z
            .object({
              start: timeSchema,
              end: timeSchema,
              kp: kpSchema.describe("Highest Kp in this stretch"),
              stormScale: stormScaleSchema,
              source: kpSourceSchema,
              cloudPercent: z
                .number()
                .nullable()
                .describe("Average cloud cover in this stretch, 0 to 100; null if unknown"),
            })
            .nullable()
            .describe(
              "The stretch of the remaining dark period that the chance is based on: the best one, or what would be the best one without clouds if the chance is cloudy; null if unknown or never dark",
            ),
          clouds: z
            .object({
              averagePercent: z
                .number()
                .describe("Average cloud cover in the remaining dark period, 0 to 100"),
              isPartial: z
                .boolean()
                .describe("True if the hourly forecast covers only part of that period"),
            })
            .nullable()
            .describe("Null if it never gets dark or there is no hourly forecast"),
          moon: moonSchema.nullable().describe("Null if it never gets dark"),
        }),
      )
      .describe("The next three nights, starting with the one in progress if there is one"),
    planning: z
      .object({
        season: z
          .object({ start: z.string(), end: z.string() })
          .nullable()
          .describe(
            "Part of the year with at least 2 hours of darkness a night, as MM-DD; null if that is all year",
          ),
        bestMonths: z
          .array(z.number())
          .describe(
            "Months (1 to 12) with the most hours that are both dark and clear, counting up to 8 hours a night",
          ),
        nightCloudPercent: z
          .array(z.number().nullable())
          .describe(
            "Average cloud cover at night, January to December; null during the midnight sun",
          ),
        darkHours: z
          .array(z.number())
          .describe("Hours of darkness per night in the middle of each month, January to December"),
        stormDaysPercent: z
          .array(z.number())
          .describe(
            "Share of days reaching storm level (Kp 5) worldwide over the past 30 years, January to December",
          ),
      })
      .describe("Long-term statistics for choosing when to go"),
    outlook: z
      .object({
        issuedAt: timeSchema.describe("Issued weekly"),
        days: z.array(
          z.object({
            date: z.iso.date().describe("UTC date"),
            maxKp: z.number().describe("Largest Kp expected that day, a whole number"),
          }),
        ),
      })
      .nullable()
      .describe(
        "Remaining days of the 27-day outlook that the three-day Kp forecast does not fully cover, which follows the Sun's rotation and gets less reliable further ahead; null if the source is unavailable or outdated",
      ),
  }),
  path: "/aurora",
  getDetailPath: ({ place }) => (place === DEFAULT_PLACE ? undefined : `/aurora?place=${place}`),
  queryHint: `You may be able to query the source directly for the Kp forecast: ${KP_URL}`,
  sources: [
    { name: "NOAA Space Weather Prediction Center", url: "https://www.swpc.noaa.gov/" },
    {
      name: "MET Norway Locationforecast (CC BY 4.0, cloud cover only, rounded)",
      url: "https://api.met.no/weatherapi/locationforecast/2.0/documentation",
    },
    { name: "NASA POWER (monthly cloud cover)", url: "https://power.larc.nasa.gov/" },
    { name: "GFZ Kp index (storm days by month), CC BY 4.0", url: "https://kp.gfz.de/en/" },
    ASTRONOMY_ENGINE,
  ],
  async load({ place: placeId, lang }) {
    const place = resolveAuroraPlace(placeId);
    const now = new Date();
    const { kp, nowcast, warnings, map, outlook, nights } = await getAuroraForecast(now, place);
    if (!kp && !nowcast && !map && !outlook) {
      return null;
    }

    // 沒有 city 參數，loadResource 不知道這個地點的時區，因此在這裡換成當地時間
    const toLocal = (date: Date) => toLocalIso(date, place.timeZone);
    const toPeriod = ({ start, end, kp: value, stormScale, status }: KpPeriod) => ({
      start: toLocal(start),
      end: toLocal(end),
      kp: value,
      stormScale,
      status,
    });
    const toNight = (night: AuroraNight) => {
      const { date, darkness } = night;
      if (darkness === "none") {
        return {
          date,
          darkness,
          darkStart: null,
          darkEnd: null,
          kp: null,
          chance: "none" as const,
          best: null,
          clouds: null,
          moon: null,
        };
      }
      const { chance, best, kp: highest, cloud } = night;
      return {
        date,
        darkness,
        darkStart: darkness === "night" ? toLocal(night.start) : null,
        darkEnd: darkness === "night" ? toLocal(night.end) : null,
        kp: highest,
        chance,
        best: best && {
          start: toLocal(best.start),
          end: toLocal(best.end),
          kp: best.kp.max,
          stormScale: best.kp.stormScale,
          source: best.kp.source,
          cloudPercent: best.cloud,
        },
        clouds: cloud && { averagePercent: cloud.average, isPartial: cloud.isPartial },
        moon: {
          illuminationFraction: round(night.moon.illumination, 3),
          aboveHorizon: night.moon.visibility,
        },
      };
    };

    const { id, latitude, longitude, geomagneticLatitude, timeZone } = place;
    const toEstimate = ({ time, kp: value, stormScale }: NonNullable<typeof nowcast>["peak"]) => ({
      time: toLocal(time),
      kp: value,
      stormScale,
    });
    const { season, best, clouds: nightCloudPercent, darkHours } = getPlaceClimate(id);

    return {
      place: {
        id,
        name: resources[lang].aurora.places[id],
        timeZone,
        latitude,
        longitude,
        geomagneticLatitude,
        neededKp: {
          low: getNeededKp(place, "low"),
          fair: getNeededKp(place, "fair"),
          good: getNeededKp(place, "good"),
        },
      },
      activity: {
        now: nowcast && toEstimate(nowcast),
        recentPeak: nowcast && toEstimate(nowcast.peak),
        warnings:
          warnings &&
          warnings.map(({ from, until, ...warning }) => ({
            ...warning,
            from: toLocal(from),
            until: toLocal(until),
          })),
      },
      geomagnetic: kp && {
        updatedAt: toLocal(kp.updatedAt),
        current: kp.current && toPeriod(kp.current),
        peak: kp.peak && toPeriod(kp.peak),
        periods: kp.periods.filter(({ end }) => end > now).map(toPeriod),
      },
      probability: map && {
        observedAt: toLocal(map.observedAt),
        forecastFor: toLocal(map.forecastAt),
        overheadPercent: map.places[place.id].overhead,
        polewardPercent: map.places[place.id].poleward,
      },
      nights: nights.map(toNight),
      planning: {
        season,
        bestMonths: best.months,
        nightCloudPercent,
        darkHours,
        stormDaysPercent: STORM_DAYS.percent,
      },
      outlook: outlook && { issuedAt: toLocal(outlook.issuedAt), days: outlook.days },
    };
  },
});
