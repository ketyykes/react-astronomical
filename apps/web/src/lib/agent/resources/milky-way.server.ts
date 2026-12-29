import z from "zod";

import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  moonPhaseSchema,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import {
  findNextNight,
  getMilkyWayNight,
  getTonightDate,
  type HiddenReason,
  type Interval,
  type MilkyWayNight,
  YEAR_NIGHTS,
} from "@/lib/astronomy/milky-way";
import { addDays } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import resources from "@/locales/all.server";

const REASONS = {
  low: "never_high_enough",
  twilight: "no_full_darkness",
  sun: "too_close_to_sun",
  moon: "moonlight",
} as const satisfies Record<HiddenReason, string>;

const windowSchema = z.object({ start: timeSchema, end: timeSchema });
const windowsSchema = z
  .array(windowSchema)
  .describe(
    "Periods of at least 30 minutes when the Sun is 18 degrees or more below the horizon, the galactic center is at least 10 degrees up, and the Moon is down or less than 15% lit",
  );
const highestSchema = z.object({
  time: timeSchema,
  altitudeDegrees: z.number(),
  azimuthDegrees: z.number().describe("0 north, 90 east"),
  direction: z.enum(["N", "NE", "E", "SE", "S", "SW", "W", "NW"]),
});

const toWindow = ({ start, end }: Interval) => ({
  start: new Date(start).toISOString(),
  end: new Date(end).toISOString(),
});

function toHighest({ time, altitude, azimuth }: NonNullable<MilkyWayNight["best"]>) {
  const direction = getDirectionKey(azimuth).toUpperCase();
  return {
    time: new Date(time).toISOString(),
    altitudeDegrees: round(altitude),
    azimuthDegrees: round(azimuth) % 360,
    direction: direction as z.input<typeof highestSchema>["direction"],
  };
}

export const milkyWay = defineResource({
  slug: "milky-way",
  toolName: "get_milky_way",
  title: "Milky Way visibility",
  description:
    "Whether the brightest part of the Milky Way (the galactic center in Sagittarius) can be seen from a city on a night, with the time window, direction, altitude and moonlight, the reason if it cannot, and the next night when it can. Use it for tonight or any night in the next 12 months. Weather and light pollution are not included: the Milky Way needs a dark place away from city lights.",
  input: commonInput
    .extend({
      date: z
        .string()
        .optional()
        .describe(
          "Night to check as YYYY-MM-DD, the local date on which the night begins, from tonight to 365 days later. Defaults to tonight.",
        ),
    })
    .superRefine(({ date, city }, context) => {
      if (date === undefined) return;
      // 網頁只有這個範圍，超出時引用的網頁會是另一晚；不存在的日期加零天後會變成別的日期
      const first = getTonightDate(new Date(), resolveCity(city));
      const last = addDays(first, YEAR_NIGHTS - 1);
      const isValid =
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        !Number.isNaN(Date.parse(date)) &&
        addDays(date, 0) === date;
      if (!isValid || date < first || date > last) {
        const message = `Expected an existing date as YYYY-MM-DD from ${first} to ${last}`;
        context.addIssue({ code: "custom", path: ["date"], message });
      }
    }),
  output: z.object({
    city: citySchema,
    date: z.iso.date().describe("Local date on which the night begins"),
    visible: z.boolean().describe("True if windows is not empty; weather is not included"),
    reason: z
      .enum(Object.values(REASONS))
      .nullable()
      .describe(
        "Why it is not visible, null if it is. never_high_enough: it never climbs to 10 degrees at this latitude. no_full_darkness: the sky does not get fully dark. too_close_to_sun: it is not high enough while the sky is dark. moonlight: a bright Moon is up",
      ),
    windows: windowsSchema,
    visibleMinutes: z.number().describe("Total length of windows"),
    darkWindows: z
      .array(windowSchema)
      .describe("When it would be visible if moonlight were ignored"),
    highest: highestSchema
      .nullable()
      .describe(
        "Highest point of the galactic center within windows, or within darkWindows if the reason is moonlight; null for the other reasons",
      ),
    moon: z
      .object({
        phase: moonPhaseSchema,
        phaseName: z.string(),
        illuminationFraction: z.number().describe("Lit fraction of the disc, 0 to 1"),
      })
      .describe("At the middle of the night"),
    nextVisibleNight: z
      .object({ date: z.iso.date(), windows: windowsSchema, highest: highestSchema })
      .nullable()
      .describe(
        "First visible night after date. The windows may fall after midnight, on the following date. Null if there is none within 366 nights",
      ),
  }),
  path: "/milky-way",
  sources: [
    {
      name: "U.S. Naval Observatory: approximate solar coordinates",
      url: "https://aa.usno.navy.mil/faq/sun_approx",
    },
    { ...ASTRONOMY_ENGINE, name: "Astronomy Engine (used to check the calculated times)" },
  ],
  load({ city: cityId, lang, date }) {
    const city = resolveCity(cityId);
    const night = getMilkyWayNight(date ?? getTonightDate(new Date(), city), city);
    const next = findNextNight(addDays(night.date, 1), city);
    const { phase, illumination } = night.moon;

    return {
      city: getCityInfo(city, lang),
      date: night.date,
      visible: night.reason === null,
      reason: night.reason && REASONS[night.reason],
      windows: night.windows.map(toWindow),
      visibleMinutes: night.minutes,
      darkWindows: night.darkCore.map(toWindow),
      highest: night.best && toHighest(night.best),
      moon: {
        phase,
        phaseName: resources[lang].sky.moonPhases[phase],
        illuminationFraction: round(illumination, 3),
      },
      nextVisibleNight: next && {
        date: next.date,
        windows: next.windows.map(toWindow),
        highest: toHighest(next.best!),
      },
    };
  },
});
