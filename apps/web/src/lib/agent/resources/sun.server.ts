import z from "zod";

import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import {
  getSolarTermsOn,
  SOLAR_TERM_IDS,
  type SolarTerm,
} from "@/lib/astronomy/solar-terms.server";
import { getNoonExtremes, getShadowRatio, getSunDay } from "@/lib/astronomy/sun-times";
import { addDays, FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import resources from "@/locales/all.server";

const MINUTE = 60_000;

const twilightTime = timeSchema.nullable();
const periodSchema = z.object({ start: timeSchema, end: timeSchema });
const hourSchema = z.object({ morning: periodSchema, evening: periodSchema });

const solarTermSchema = z.object({
  id: z.enum(SOLAR_TERM_IDS),
  name: z.string(),
  time: timeSchema.describe(
    "Exact moment the term begins. The term is counted from the start of that local date",
  ),
});

const toIso = (time: number) => new Date(time).toISOString();
const toIsoOrNull = (time: number | null) => (time === null ? null : toIso(time));

export const sun = defineResource({
  slug: "sun",
  toolName: "get_sun_times",
  title: "Sunrise and sunset",
  description:
    "Sunrise, sunset, solar noon, day length, twilight, golden hour and blue hour in a city on any date from 1900 to 2100, with the direction of the rising and setting Sun, and the current and next of the 24 solar terms. Use it for questions such as when it gets dark, when the first light of a day is, how long a day is, or when a vertical pole casts no shadow. Times are rounded to the nearest minute and assume a flat horizon at sea level: mountains, buildings, elevation and weather are not included.",
  input: commonInput.extend({
    date: z
      .string()
      .refine(isSelectableDate, `Expected YYYY-MM-DD from ${FIRST_DATE} to ${LAST_DATE}`)
      .meta({ format: "date" })
      .optional()
      .describe(
        `Local date as YYYY-MM-DD, from ${FIRST_DATE} to ${LAST_DATE}. Defaults to today in the city.`,
      ),
  }),
  output: z.object({
    city: citySchema,
    date: z.iso.date(),
    sunrise: timeSchema.describe("When the upper edge of the Sun reaches the horizon"),
    sunriseAzimuthDegrees: z.number().describe("Direction of sunrise: 0 north, 90 east"),
    solarNoon: timeSchema.describe("When the Sun is highest"),
    solarNoonAltitudeDegrees: z.number(),
    solarNoonShadowRatio: z
      .number()
      .describe(
        "Length of the noon shadow, the shortest of the day, divided by the object's height",
      ),
    shortestNoonShadowDates: z
      .array(z.iso.date())
      .describe(
        "Days of that year with the shortest noon shadow. Two between the tropics, when the Sun passes overhead (zero shadow days); one elsewhere",
      ),
    sunset: timeSchema.describe("When the upper edge of the Sun drops below the horizon"),
    sunsetAzimuthDegrees: z.number().describe("Direction of sunset: 180 south, 270 west"),
    daylightMinutes: z.number().describe("From sunrise to sunset"),
    changeFromPreviousDaySeconds: z
      .number()
      .describe("How much longer the day is than the previous one; negative if shorter"),
    twilight: z
      .object({
        astronomicalDawn: twilightTime.describe("Sun 18 degrees below the horizon"),
        nauticalDawn: twilightTime.describe("Sun 12 degrees below the horizon"),
        civilDawn: twilightTime.describe(
          "Sun 6 degrees below the horizon; commonly called first light",
        ),
        civilDusk: twilightTime.describe("Sun 6 degrees below the horizon"),
        nauticalDusk: twilightTime.describe(
          "Sun 12 degrees below the horizon; dark enough to start stargazing",
        ),
        astronomicalDusk: twilightTime.describe(
          "Sun 18 degrees below the horizon; fully dark. Can fall after midnight, on the next date",
        ),
      })
      .describe("Null when the Sun does not get that low, such as London in midsummer"),
    goldenHour: hourSchema.describe(
      "While the Sun is between 6 degrees above and 4 degrees below the horizon. There is no official definition",
    ),
    blueHour: hourSchema.describe(
      "While the Sun is between 4 and 6 degrees below the horizon. There is no official definition",
    ),
    solarTerm: z
      .object({ current: solarTermSchema, next: solarTermSchema })
      .nullable()
      .describe(
        "The traditional East Asian solar term (one of 24) that date falls in, and the next one; null before the first term of 2026 (about 5 January) and from the December solstice of 2035",
      ),
  }),
  path: "/sun",
  sources: [
    {
      name: "U.S. Naval Observatory: definitions of sunrise, sunset and twilight",
      url: "https://aa.usno.navy.mil/faq/RST_defs",
    },
    { ...ASTRONOMY_ENGINE, name: "Astronomy Engine (used to check the calculated times)" },
  ],
  load({ city: cityId, lang, date }) {
    const city = resolveCity(cityId);
    const day = getSunDay(date ?? getLocalDate(new Date(), city.timeZone), city);
    const { morning, evening, daylight } = day;
    const terms = getSolarTermsOn(day.date, city.timeZone);
    const toSolarTerm = ({ id, time }: SolarTerm) => ({
      id,
      name: resources[lang].calendar.solarTerms.names[id],
      time: time.toISOString(),
    });
    const previous = getSunDay(addDays(day.date, -1), city);

    return {
      city: getCityInfo(city, lang),
      date: day.date,
      sunrise: toIso(morning.horizon),
      sunriseAzimuthDegrees: round(day.sunriseAzimuth),
      solarNoon: toIso(day.noon),
      solarNoonAltitudeDegrees: round(day.noonAltitude),
      solarNoonShadowRatio: round(getShadowRatio(day.noonAltitude), 2),
      shortestNoonShadowDates: getNoonExtremes(Number(day.date.slice(0, 4)), city).highest.map(
        ({ date }) => date,
      ),
      sunset: toIso(evening.horizon),
      sunsetAzimuthDegrees: round(day.sunsetAzimuth),
      daylightMinutes: round(daylight / MINUTE),
      changeFromPreviousDaySeconds: round((daylight - previous.daylight) / 1000),
      twilight: {
        astronomicalDawn: toIsoOrNull(morning.astronomical),
        nauticalDawn: toIsoOrNull(morning.nautical),
        civilDawn: toIsoOrNull(morning.civil),
        civilDusk: toIsoOrNull(evening.civil),
        nauticalDusk: toIsoOrNull(evening.nautical),
        astronomicalDusk: toIsoOrNull(evening.astronomical),
      },
      // 清單中的城市緯度都在 52 度以內，每天都會經過這些高度
      goldenHour: {
        morning: { start: toIso(morning.blue!), end: toIso(morning.golden!) },
        evening: { start: toIso(evening.golden!), end: toIso(evening.blue!) },
      },
      blueHour: {
        morning: { start: toIso(morning.civil!), end: toIso(morning.blue!) },
        evening: { start: toIso(evening.blue!), end: toIso(evening.civil!) },
      },
      solarTerm: terms && { current: toSolarTerm(terms.current), next: toSolarTerm(terms.next) },
    };
  },
});
