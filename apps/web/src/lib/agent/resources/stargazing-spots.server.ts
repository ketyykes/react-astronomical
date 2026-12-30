import z from "zod";

import {
  ASTRONOMY_ENGINE,
  commonInput,
  defineResource,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { loadSpotNights } from "@/lib/stargazing-spots/spot-nights.server";
import { STARGAZING_SPOTS } from "@/lib/stargazing-spots/spots";
import resources from "@/locales/all.server";

const spotIdSchema = z.enum(STARGAZING_SPOTS.map(({ id }) => id));

export const stargazingSpots = defineResource({
  slug: "stargazing-spots",
  toolName: "get_stargazing_spots",
  title: "Stargazing spots in Taiwan",
  description:
    "Compares the cloud forecast for tonight and the next two nights at 16 stargazing spots in Taiwan, such as Hehuanshan, Alishan, Tataka and Longpan Park. Use it for questions such as which stargazing spot in Taiwan has the least cloud tonight. Light pollution, opening hours and closures are not included, so always point people to officialUrl before they go.",
  input: z.strictObject({
    spot: spotIdSchema.optional().describe("Only this place. Returns every place when omitted."),
    lang: commonInput.shape.lang,
  }),
  output: z.object({
    clearestSpot: spotIdSchema
      .nullable()
      .describe(
        "Spot with the least cloud on the first night listed, among those that stay clear for a while; null if every spot has too much cloud, or without a forecast. Does not mean it is open",
      ),
    spots: z.array(
      z.object({
        id: spotIdSchema,
        name: z.string(),
        area: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        elevationMeters: z.number().nullable(),
        officialUrl: z
          .url()
          .describe(
            "Page of the managing authority or a government tourism site; check it for opening hours and closures",
          ),
        nights: z.array(
          z.object({
            date: z.iso.date().describe("Local date on which the night begins"),
            rating: z
              .enum(["good", "mixed", "poor", "unknown"])
              .describe("Same rules as get_stargazing_forecast"),
            bestWindow: z
              .object({
                start: timeSchema,
                end: timeSchema,
                averageCloudPercent: z.number(),
                hasBrightMoon: z.boolean(),
              })
              .nullable()
              .describe("Clearest period among the dark hours; null if poor or unknown"),
          }),
        ),
      }),
    ),
  }),
  path: "/stargazing/taiwan",
  sources: [
    {
      name: "MET Norway (cloud forecast, CC BY 4.0; processed by this site)",
      url: "https://api.met.no/weatherapi/locationforecast/2.0/documentation",
    },
    {
      name: "Central Weather Administration, Taiwan: stargazing sites",
      url: "https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html",
    },
    ASTRONOMY_ENGINE,
  ],
  async load({ spot: id, lang }) {
    const { spots, clearest } = await loadSpotNights(new Date());
    const { spots: texts } = resources[lang]["stargazing-spots"];
    return {
      clearestSpot: clearest?.id ?? null,
      spots: spots
        .filter(({ spot }) => id === undefined || spot.id === id)
        .map(({ spot, nights }) => ({
          id: spot.id,
          name: texts[spot.id].name,
          area: texts[spot.id].place,
          latitude: spot.latitude,
          longitude: spot.longitude,
          elevationMeters: spot.elevation,
          officialUrl: spot.officialUrl,
          nights: nights.map(({ date, rating, window, isMoonlit }) => ({
            date,
            rating,
            bestWindow: window && {
              start: window.start.toISOString(),
              end: window.end.toISOString(),
              averageCloudPercent: round(window.cloud),
              hasBrightMoon: isMoonlit,
            },
          })),
        })),
    };
  },
});
