import z from "zod";

import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  constellationSchema,
  defineResource,
  getCityInfo,
  getLunarDateInfo,
  HYG_CATALOG,
  LUNAR_CALENDAR,
  lunarDateSchema,
  moonPhaseSchema,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { type BirthdayError, getBirthdayError, getBirthdayRange } from "@/lib/astronomy/birthday";
import { type BirthdayStarResult, getBirthdaySky } from "@/lib/astronomy/birthday.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

const ERROR_MESSAGES: Record<BirthdayError, string> = {
  malformed: "Expected YYYY-MM-DD",
  nonexistent: "This date does not exist",
  tooEarly: "The date is too early",
  future: "The date is in the future",
};

const starSchema = z.object({
  id: z.string(),
  name: z.string(),
  distanceLightYears: z.number().describe("Measured, so approximate"),
  magnitude: z.number().describe("Apparent magnitude; lower is brighter"),
  rightAscensionDegrees: z.number().describe("J2000"),
  declinationDegrees: z.number().describe("J2000"),
  status: z
    .enum(["arrived", "traveling"])
    .describe(
      "arrived: the star is no farther in light-years than the age. traveling: the person is younger than the distance of the nearest star visible from the city, so light that left it at birth has not arrived yet",
    ),
  ageAtDeparture: z
    .number()
    .optional()
    .describe("Only if arrived: age in years when the light reaching Earth today left the star"),
  departureYear: z
    .number()
    .optional()
    .describe("Only if arrived: year when the light reaching Earth today left the star"),
  yearsRemaining: z
    .number()
    .optional()
    .describe("Only if traveling: years until light that left the star at birth arrives"),
});

function getStarTiming(star: BirthdayStarResult) {
  if (star.status === "arrived") {
    return { ageAtDeparture: round(star.ageAtDeparture, 1), departureYear: star.departureYear };
  }
  return { yearsRemaining: round(star.yearsRemaining, 1) };
}

export const birthday = defineResource({
  slug: "birthday",
  toolName: "get_birthday_sky",
  example: { date: "1995-08-17" },
  title: "Birthday sky",
  description:
    "The evening sky over a city on a birthday (Moon phase, naked-eye planets, the constellation the Sun was really in), the Chinese lunar date and the next lunar birthdays, the age on seven other planets, and a star whose distance in light-years is close to the age. Requires date. Weather is not included.",
  input: commonInput
    .extend({
      date: z
        .string("Required. Expected YYYY-MM-DD, from 1900-01-01 to today in the city")
        .describe("Birthday as YYYY-MM-DD, from 1900-01-01 to today in the city. Required."),
    })
    .superRefine(({ date, city: cityId }, context) => {
      const city = resolveCity(cityId);
      const now = new Date();
      const error = getBirthdayError(date, city, now);
      if (error) {
        const { first, last } = getBirthdayRange(city, now);
        const message = `${ERROR_MESSAGES[error]}. Accepted dates: ${first} to ${last}`;
        context.addIssue({ code: "custom", path: ["date"], message });
      }
    }),
  output: z.object({
    city: citySchema,
    date: z.iso.date().describe("Local date in the city"),
    chartTime: timeSchema.describe(
      "21:00 local time, or when it got dark if that was later; the Moon is for this time",
    ),
    isTwilightAllNight: z
      .boolean()
      .describe("True if the sky never became fully dark (Sun 18 degrees below the horizon)"),
    moon: z.object({
      phase: moonPhaseSchema,
      phaseName: z.string(),
      illuminationFraction: z.number().describe("Lit fraction of the disc, 0 to 1"),
    }),
    lunarBirthday: z
      .object({
        lunarDate: lunarDateSchema,
        upcoming: z
          .array(
            z.object({
              date: z.iso.date().describe("Gregorian date"),
              isShortMonth: z
                .boolean()
                .describe("Born on day 30, but the month has only 29 days, so day 29 is used"),
            }),
          )
          .describe(
            "The next five lunar birthdays from today in the city, up to 2100. A leap-month birthday uses the same leap month in years that have it and the regular month in other years",
          ),
        sameDayBirthdays: z
          .array(z.object({ date: z.iso.date(), age: z.number() }))
          .describe(
            "Past and future birthdays that fall on the lunar birthday of that year, up to lastYear",
          ),
        lastYear: z.number().describe("Year of the 100th birthday, or 2100 if that is earlier"),
      })
      .describe("Chinese lunar birthday, converted from the calendar day of birth"),
    visiblePlanets: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          bestTime: timeSchema.describe(
            "When the planet was highest while the Sun was at least 6 degrees below the horizon",
          ),
          altitudeDegrees: z.number().describe("Height above the horizon at bestTime"),
          azimuthDegrees: z.number().describe("Direction at bestTime: 0 north, 90 east"),
          magnitude: z.number().describe("Apparent magnitude; lower is brighter"),
        }),
      )
      .describe(
        "Naked-eye planets at least 10 degrees above the horizon for 5 minutes or more while the Sun was at least 6 degrees below it that night, not necessarily at chartTime",
      ),
    sunConstellation: constellationSchema.describe(
      "Astronomical constellation the Sun was in at local noon; not the astrological sign",
    ),
    daysSinceBirth: z.number(),
    planetAges: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          orbitalPeriodDays: z.number().describe("Sidereal period in Earth days"),
          years: z.number().describe("daysSinceBirth divided by orbitalPeriodDays"),
          nextBirthday: z.iso.date().describe("When the next whole year on the planet is reached"),
        }),
      )
      .describe("Mercury to Neptune without Earth"),
    birthdayStar: starSchema.describe(
      "Named star that can be seen from the city at some time of the year, whose distance in light-years is closest to the age without exceeding it; if the age is below every distance (status traveling), the nearest such star",
    ),
  }),
  path: "/birthday",
  sources: [
    ASTRONOMY_ENGINE,
    {
      name: "NASA Planetary Fact Sheets",
      url: "https://nssdc.gsfc.nasa.gov/planetary/planetfact.html",
    },
    HYG_CATALOG,
    LUNAR_CALENDAR,
  ],
  load({ city: cityId, lang, date }) {
    const city = resolveCity(cityId);
    const { chart, moon, lunarBirthday, planets, sunConstellation, star, ...result } =
      getBirthdaySky(date, city, new Date());
    const { sky, planets: planetTexts, birthday: birthdayTexts } = resources[lang];

    return {
      city: getCityInfo(city, lang),
      date,
      chartTime: chart.time.toISOString(),
      isTwilightAllNight: result.isTwilightAllNight,
      moon: {
        phase: moon.phase,
        phaseName: sky.moonPhases[moon.phase],
        illuminationFraction: round(moon.illumination, 3),
      },
      lunarBirthday: {
        lunarDate: getLunarDateInfo(lunarBirthday.lunar),
        upcoming: lunarBirthday.upcoming,
        sameDayBirthdays: lunarBirthday.sameDays,
        lastYear: lunarBirthday.lastYear,
      },
      visiblePlanets: planets.map((planet) => ({
        id: planet.id,
        name: sky.planets[planet.id],
        bestTime: planet.bestTime.toISOString(),
        altitudeDegrees: round(planet.altitude, 1),
        azimuthDegrees: round(planet.azimuth, 1),
        magnitude: round(planet.magnitude, 1),
      })),
      sunConstellation: { id: sunConstellation, name: sky.constellations[sunConstellation] },
      daysSinceBirth: result.daysSinceBirth,
      planetAges: result.planetAges.map(({ id, orbitalPeriodDays, years, nextBirthday }) => ({
        id,
        name: planetTexts.names[id],
        orbitalPeriodDays,
        years: round(years, 2),
        nextBirthday,
      })),
      birthdayStar: {
        id: star.id,
        name: birthdayTexts.stars[star.id],
        distanceLightYears: star.distanceLightYears,
        magnitude: star.magnitude,
        rightAscensionDegrees: star.rightAscension,
        declinationDegrees: star.declination,
        status: star.status,
        ...getStarTiming(star),
      },
    };
  },
});
