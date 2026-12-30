import z from "zod";

import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  IMO_CALENDAR,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { getUpcomingNights } from "@/lib/astronomy/meteor-showers.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

export const meteorShowers = defineResource({
  slug: "meteor-showers",
  toolName: "get_meteor_showers",
  title: "Meteor showers",
  description:
    "The next peak of each of 13 major meteor showers, with the best hours to watch from a city, expected meteors per hour in a city, a suburb and a dark sky, and moonlight. Use it for when, where and whether a meteor shower is worth watching.",
  input: commonInput,
  output: z.object({
    city: citySchema,
    showers: z
      .array(
        z.object({
          id: z.string().describe("Also the slug of the web page at /meteor-showers/{id}"),
          name: z.string(),
          peakTime: timeSchema,
          zenithalHourlyRate: z
            .number()
            .describe("Theoretical maximum under perfect conditions; meteorsPerHour is realistic"),
          moonIlluminationFraction: z.number().describe("On the best night, 0 to 1"),
          radiantNeverRises: z
            .boolean()
            .describe("True if the radiant stays below the horizon all night in this city"),
          bestViewing: z
            .object({
              from: timeSchema,
              until: timeSchema,
              meteorsPerHour: z
                .number()
                .describe("Expected at the best moment under a dark sky; same as bySky.dark"),
              bySky: z
                .object({ city: z.number(), suburb: z.number(), dark: z.number() })
                .describe(
                  "Meteors per hour in a city center (stars to magnitude 4 visible), a suburb (5.5) and a dark mountain sky (6.5); 0 means fewer than 1",
                ),
              radiantAltitudeDegrees: z.number(),
              radiantAzimuthDegrees: z.number().describe("0 north, 90 east"),
              moonlight: z.enum(["none", "mild", "severe"]).describe("Interference by moonlight"),
            })
            .nullable()
            .describe("Null if no meteors can be expected from this city"),
        }),
      )
      .describe("In order of peak time"),
  }),
  path: "/meteor-showers",
  sources: [IMO_CALENDAR, ASTRONOMY_ENGINE],
  load({ city: cityId, lang }) {
    const city = resolveCity(cityId);

    return {
      city: getCityInfo(city, lang),
      showers: getUpcomingNights(new Date(), city).map(
        ({ shower, peak, best, isRadiantNeverUp, moon }) => ({
          id: shower.id,
          name: resources[lang].meteors.names[shower.id],
          peakTime: peak.toISOString(),
          zenithalHourlyRate: shower.zhr,
          moonIlluminationFraction: round(moon.illumination, 3),
          radiantNeverRises: isRadiantNeverUp,
          bestViewing: best && {
            from: best.from.toISOString(),
            until: best.to.toISOString(),
            meteorsPerHour: best.rate,
            bySky: best.rates,
            radiantAltitudeDegrees: round(best.radiantAltitude, 1),
            radiantAzimuthDegrees: round(best.radiantAzimuth, 1),
            moonlight: best.interference,
          },
        }),
      ),
    };
  },
});
