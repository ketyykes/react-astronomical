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
  moonPhaseSchema,
  moonSideSchema,
  round,
  timeSchema,
  toIso,
} from "@/lib/agent/define-resource.server";
import { getMoonNeighbors } from "@/lib/astronomy/moon-neighbors.server";
import {
  getDayPhase,
  getMoonMonth,
  getMoonNight,
  getMoonNow,
  getMoonState,
  getTonightDate,
  getUpcomingQuarters,
} from "@/lib/astronomy/moon.server";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

const UPCOMING_QUARTERS = 8;

export const moon = defineResource({
  slug: "moon",
  toolName: "get_moon",
  title: "Moon phases, moonrise and moonset",
  description:
    "When the Moon can be seen on a night, its phase, illumination, moonrise and moonset, the planets and bright stars beside it, the Chinese lunar date, the Moon right now, the next principal phases, and a daily calendar for one month. Use it for what the bright star next to the Moon is, for tonight or any date from 1900 to 2100, for the next full or new moon, and for moonrise or moonset times. Times are rounded to the nearest minute and assume a flat horizon: mountains, buildings and weather are not included.",
  input: commonInput.extend({
    date: z
      .string()
      .refine(isSelectableDate, `Expected YYYY-MM-DD from ${FIRST_DATE} to ${LAST_DATE}`)
      .meta({ format: "date" })
      .optional()
      .describe(
        `Local date as YYYY-MM-DD, from ${FIRST_DATE} to ${LAST_DATE}; the night that starts on it is returned. Defaults to tonight in the city.`,
      ),
    // 範圍與 resolveMonth 相同，超出時要回報錯誤，不可默默改用本月
    month: z
      .string()
      .regex(/^(19\d\d|20\d\d|2100)-(0[1-9]|1[0-2])$/, "Expected YYYY-MM from 1900-01 to 2100-12")
      .optional()
      .describe(
        "Month of the calendar as YYYY-MM, from 1900-01 to 2100-12. Defaults to the month of the date.",
      ),
  }),
  output: z.object({
    city: citySchema,
    now: z.object({
      phase: moonPhaseSchema,
      phaseName: z.string(),
      phaseAngleDegrees: z.number().describe("0 new moon, 90 first quarter, 180 full moon"),
      illuminationFraction: z.number().describe("Lit fraction of the disc, 0 to 1"),
      distanceKm: z.number().describe("From the center of Earth"),
      isAboveHorizon: z.boolean(),
      moonrise: timeSchema.describe("For tonight; same as in night when no date is given"),
      moonset: timeSchema.describe("For tonight; same as in night when no date is given"),
    }),
    night: z
      .object({
        date: z.iso.date().describe("The night from sunset on this date to the next sunrise"),
        visibility: z
          .enum(["all", "afterRise", "beforeSet", "dawn", "dusk", "none"])
          .describe(
            "When the Moon is up between sunset and sunrise: all night, after moonrise, until moonset, a thin crescent low in the sky just before sunrise (dawn) or after sunset (dusk), or not visible (none)",
          ),
        phase: moonPhaseSchema.describe("Same as for this date in calendar"),
        phaseName: z.string(),
        illuminationFraction: z.number().describe("At 21:00 local time, 0 to 1"),
        lunarDate: lunarDateSchema,
        festival: lunarFestivalSchema,
        moonrise: timeSchema.describe("Can be after midnight, on the next date"),
        highest: timeSchema.describe("When the Moon crosses the meridian after that moonrise"),
        highestAltitudeDegrees: z.number(),
        moonset: timeSchema.describe("The moonset after that moonrise"),
        neighbors: z
          .array(
            z.object({
              kind: z.enum(["planet", "star"]),
              id: z.string(),
              name: z.string(),
              time: timeSchema.describe(
                "When they are closest while both can be seen that night: Sun at least 6 degrees below the horizon, Moon at least 5 and the planet or star at least 10 degrees up",
              ),
              separationDegrees: z
                .number()
                .describe("From the center of the Moon, seen from the city"),
              side: moonSideSchema.nullable(),
              isHiddenByMoon: z.boolean().describe("The Moon covers it at that time"),
            }),
          )
          .describe(
            "Naked-eye planets, and Aldebaran, Pollux, Regulus, Spica and Antares, within 10 degrees of the Moon, nearest first. Empty if there are none or the Moon is not visible",
          ),
      })
      .describe("The Moon on the requested night"),
    upcomingPhases: z
      .array(
        z.object({
          phase: z.enum(["new", "firstQuarter", "full", "lastQuarter"]),
          phaseName: z.string(),
          time: timeSchema,
        }),
      )
      .describe("Starting now, whatever the requested date"),
    calendar: z.object({
      month: z.string().describe("YYYY-MM"),
      days: z.array(
        z.object({
          date: z.iso.date().describe("Local date in the city"),
          phase: moonPhaseSchema,
          phaseName: z.string(),
          illuminationFraction: z.number().describe("At 21:00 local time, 0 to 1"),
          phaseTime: timeSchema
            .optional()
            .describe("Exact moment, only on days with a new, quarter or full moon"),
          lunarDate: lunarDateSchema,
          moonrise: timeSchema.nullable().describe("On this date; null about once a month"),
          moonset: timeSchema.nullable().describe("On this date; null about once a month"),
        }),
      ),
    }),
  }),
  path: "/moon",
  sources: [ASTRONOMY_ENGINE, LUNAR_CALENDAR],
  load({ city: cityId, lang, date, month }) {
    const city = resolveCity(cityId);
    const now = new Date();
    const state = getMoonState(now);
    const tonight = getMoonNight(getTonightDate(now, city), city);
    const night = date === undefined ? tonight : getMoonNight(date, city);
    const calendar = getMoonMonth(month ?? night.date.slice(0, 7), city);
    const nightPhase = getDayPhase(night.phaseAngle, night.quarter);
    const { moonPhases } = resources[lang].sky;

    return {
      city: getCityInfo(city, lang),
      now: {
        phase: state.phase,
        phaseName: moonPhases[state.phase],
        phaseAngleDegrees: round(state.phaseAngle, 1),
        illuminationFraction: round(state.illumination, 3),
        distanceKm: round(state.distanceKm),
        isAboveHorizon: getMoonNow(now, city).isUp,
        moonrise: tonight.rise.toISOString(),
        moonset: tonight.set.toISOString(),
      },
      night: {
        date: night.date,
        visibility: night.visibility.kind,
        phase: nightPhase,
        phaseName: moonPhases[nightPhase],
        illuminationFraction: round(night.illumination, 3),
        lunarDate: getLunarDateInfo(night.lunar),
        festival: night.festival,
        moonrise: night.rise.toISOString(),
        highest: night.transit.toISOString(),
        highestAltitudeDegrees: round(night.transitAltitude),
        moonset: night.set.toISOString(),
        neighbors: getMoonNeighbors(night.date, city).map((neighbor) => ({
          kind: neighbor.kind,
          id: neighbor.id,
          name:
            neighbor.kind === "planet"
              ? resources[lang].sky.planets[neighbor.id]
              : resources[lang].sky.stars[neighbor.id],
          time: neighbor.time.toISOString(),
          separationDegrees: round(neighbor.separation, 1),
          side: neighbor.side,
          isHiddenByMoon: neighbor.side === null,
        })),
      },
      upcomingPhases: getUpcomingQuarters(now, UPCOMING_QUARTERS).map(({ name, time }) => ({
        phase: name,
        phaseName: moonPhases[name],
        time: time.toISOString(),
      })),
      calendar: {
        month: calendar.month,
        days: calendar.days.map(
          ({ date: day, phase, illumination, quarter, lunar, rise, set }) => ({
            date: day,
            phase,
            phaseName: moonPhases[phase],
            illuminationFraction: round(illumination, 3),
            phaseTime: quarter?.time.toISOString(),
            lunarDate: getLunarDateInfo(lunar),
            moonrise: toIso(rise),
            moonset: toIso(set),
          }),
        ),
      },
    };
  },
});
