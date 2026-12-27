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
import {
  getMoonMonth,
  getMoonState,
  getUpcomingQuarters,
  resolveMonth,
} from "@/lib/astronomy/moon.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales";

const UPCOMING_QUARTERS = 8;

export const moon = defineResource({
  slug: "moon",
  toolName: "get_moon",
  title: "Moon phases",
  description:
    "The Moon right now (phase, illumination, distance, rise and set), the next principal phases, and a daily phase calendar for one month. Use it for the current phase, the next full or new moon, or the phase on a given date.",
  input: commonInput.extend({
    // 範圍與 resolveMonth 相同，超出時要回報錯誤，不可默默改用本月
    month: z
      .string()
      .regex(/^(19\d\d|20\d\d|2100)-(0[1-9]|1[0-2])$/, "Expected YYYY-MM from 1900-01 to 2100-12")
      .optional()
      .describe(
        "Month of the calendar as YYYY-MM, from 1900-01 to 2100-12. Defaults to the current month in the city.",
      ),
  }),
  output: z.object({
    city: citySchema,
    now: z.object({
      phase: moonPhaseSchema,
      phaseName: z.string(),
      phaseAngleDegrees: z.number().describe("0 new moon, 90 first quarter, 180 full moon"),
      illuminationFraction: z.number().describe("Lit fraction of the disc, 0 to 1"),
      distanceKm: z.number().describe("From the centre of Earth"),
      moonrise: z.iso
        .datetime()
        .nullable()
        .describe("Current or coming night; null if there is none"),
      moonset: z.iso
        .datetime()
        .nullable()
        .describe("Current or coming night; null if there is none"),
    }),
    upcomingPhases: z.array(
      z.object({
        phase: z.enum(["new", "firstQuarter", "full", "lastQuarter"]),
        phaseName: z.string(),
        time: z.iso.datetime(),
      }),
    ),
    calendar: z.object({
      month: z.string().describe("YYYY-MM"),
      days: z.array(
        z.object({
          date: z.iso.date().describe("Local date in the city"),
          phase: moonPhaseSchema,
          phaseName: z.string(),
          illuminationFraction: z.number().describe("At 21:00 local time, 0 to 1"),
          phaseTime: z.iso
            .datetime()
            .optional()
            .describe("Exact moment, only on days with a new, quarter or full moon"),
        }),
      ),
    }),
  }),
  path: "/moon",
  sources: [ASTRONOMY_ENGINE],
  load({ city: cityId, lang, month }) {
    const city = resolveCity(cityId);
    const now = new Date();
    const state = getMoonState(now);
    const { moonrise, moonset } = getTonight(now, city).moon;
    const calendar = getMoonMonth(resolveMonth(month ?? null, now, city), city);
    const { moonPhases } = resources[lang].sky;

    return {
      city: getCityInfo(city, lang),
      now: {
        phase: state.phase,
        phaseName: moonPhases[state.phase],
        phaseAngleDegrees: round(state.phaseAngle, 1),
        illuminationFraction: round(state.illumination, 3),
        distanceKm: round(state.distanceKm),
        moonrise: toIso(moonrise),
        moonset: toIso(moonset),
      },
      upcomingPhases: getUpcomingQuarters(now, UPCOMING_QUARTERS).map(({ name, time }) => ({
        phase: name,
        phaseName: moonPhases[name],
        time: time.toISOString(),
      })),
      calendar: {
        month: calendar.month,
        days: calendar.days.map(({ date, phase, illumination, quarter }) => ({
          date,
          phase,
          phaseName: moonPhases[phase],
          illuminationFraction: round(illumination, 3),
          phaseTime: quarter?.time.toISOString(),
        })),
      },
    };
  },
});
