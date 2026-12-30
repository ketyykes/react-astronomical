import z from "zod";

import { commonInput, defineResource, timeSchema } from "@/lib/agent/define-resource.server";
import {
  FIRST_STREET_YEAR,
  getStreetSunsets,
  getUpcomingStreetSunsets,
  LAST_STREET_YEAR,
  STREETS,
} from "@/lib/astronomy/street-sunsets";
import resources from "@/locales/all.server";

export const streetSunsets = defineResource({
  slug: "street-sunsets",
  toolName: "get_street_sunsets",
  title: "Street sunsets in Taiwan",
  description: `The days on which the setting Sun lines up with a street in Taiwan (懸日, like Manhattanhenge), for the 8 streets covered by the Central Weather Administration, in any year from ${FIRST_STREET_YEAR} to ${LAST_STREET_YEAR}. Each street has two events a year of three days each. Calculated, not an official forecast: dates match the administration's for 2025 to 2027 and may differ by one day in other years. Clouds and new buildings are not included.`,
  input: z.strictObject({
    year: z.coerce
      .number()
      .int()
      .min(FIRST_STREET_YEAR)
      .max(LAST_STREET_YEAR)
      .optional()
      .describe(
        `Year, from ${FIRST_STREET_YEAR} to ${LAST_STREET_YEAR}. Defaults to the year of the next event.`,
      ),
    lang: commonInput.shape.lang,
  }),
  output: z.object({
    year: z.number(),
    events: z.array(
      z.object({
        street: z.object({
          id: z.string(),
          name: z.string(),
          place: z.string(),
          section: z.string().describe("Stretch of the street to stand on, looking west"),
          azimuthDegrees: z
            .number()
            .describe("Direction to look along the street: 180 south, 270 west"),
        }),
        days: z.array(
          z.object({
            date: z.iso.date(),
            time: timeSchema.describe(
              "When the Sun reaches the middle of the street, in Taiwan time. The 10 minutes before and after are also good",
            ),
          }),
        ),
      }),
    ),
  }),
  path: "/sun/street-sunsets",
  getDetailPath: ({ year }) => (year ? `/sun/street-sunsets?year=${year}` : undefined),
  sources: [
    {
      name: "Central Weather Administration, Taiwan: 2025 to 2027 forecasts (street directions, and used to check the calculated dates)",
      url: "https://www.cwa.gov.tw/Data/astronomy/2027_hanging_sun_forecast.pdf",
    },
  ],
  load({ year: yearInput, lang }) {
    const [next] = getUpcomingStreetSunsets(new Date());
    const year = yearInput ?? Number(next.days[0].date.slice(0, 4));
    const texts = resources[lang]["street-sunsets"].streets;
    return {
      year,
      events: getStreetSunsets(year).map(({ street: id, days }) => ({
        street: {
          id,
          ...texts[id],
          azimuthDegrees: STREETS.find((street) => street.id === id)!.azimuth,
        },
        days: days.map(({ date, time }) => ({ date, time: new Date(time).toISOString() })),
      })),
    };
  },
});
