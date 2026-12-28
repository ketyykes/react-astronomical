import z from "zod";

import {
  ASTRONOMY_ENGINE,
  commonInput,
  defineResource,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { getAuroraForecast, KP_URL } from "@/lib/aurora/aurora-forecast.server";
import { KP_STATUSES, type KpPeriod, STORM_SCALES } from "@/lib/aurora/kp-forecast.server";
import type { AuroraNight } from "@/lib/aurora/nights.server";
import { AURORA_PLACES, resolveAuroraPlace } from "@/lib/aurora/places";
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
  description:
    "Northern and southern lights forecast for one of eight popular aurora destinations: current and 3-day Kp index, the aurora probability from the OVATION model, darkness and moonlight for the next three nights, and a 27-day Kp outlook. Use it for whether an aurora may be visible at a destination or how active the geomagnetic field is. Weather is not included and clouds hide the aurora, so tell the user to check the local forecast too. Compiled by this site from NOAA Space Weather Prediction Center data; it is not an official forecast. A null section means that its source is unavailable, not that activity is low.",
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
    }),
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
            })
            .nullable()
            .describe(
              "Highest forecast Kp in what remains of the dark period; null if it never gets dark, the forecast does not reach this night or the source is unavailable",
            ),
          moon: moonSchema.nullable().describe("Null if it never gets dark"),
        }),
      )
      .describe("The next three nights, starting with the one in progress if there is one"),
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
        "Remaining days of the 27-day outlook, which follows the Sun's rotation and gets less reliable further ahead; null if the source is unavailable or outdated",
      ),
  }),
  path: "/aurora",
  getDetailPath: ({ place }) => (place === DEFAULT_PLACE ? undefined : `/aurora?place=${place}`),
  queryHint: `You may be able to query the source directly for the Kp forecast: ${KP_URL}`,
  sources: [
    { name: "NOAA Space Weather Prediction Center", url: "https://www.swpc.noaa.gov/" },
    ASTRONOMY_ENGINE,
  ],
  async load({ place: placeId, lang }) {
    const place = resolveAuroraPlace(placeId);
    const now = new Date();
    const { kp, map, outlook, nights } = await getAuroraForecast(now, place);
    if (!kp && !map && !outlook) {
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
        return { date, darkness, darkStart: null, darkEnd: null, kp: null, moon: null };
      }
      return {
        date,
        darkness,
        darkStart: darkness === "night" ? toLocal(night.start) : null,
        darkEnd: darkness === "night" ? toLocal(night.end) : null,
        kp: night.kp,
        moon: {
          illuminationFraction: round(night.moon.illumination, 3),
          aboveHorizon: night.moon.visibility,
        },
      };
    };

    return {
      place: { ...place, name: resources[lang].aurora.places[place.id] },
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
      outlook: outlook && { issuedAt: toLocal(outlook.issuedAt), days: outlook.days },
    };
  },
});
