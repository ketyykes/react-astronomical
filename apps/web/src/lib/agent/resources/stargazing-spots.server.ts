import z from "zod";

import {
  ASTRONOMY_ENGINE,
  commonInput,
  defineResource,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { loadSpotNights } from "@/lib/stargazing-spots/spot-nights.server";
import { type AlertSpotId, SPOTS_CHECKED_ON, STARGAZING_SPOTS } from "@/lib/stargazing-spots/spots";
import resources from "@/locales/all.server";

const spotIdSchema = z.enum(STARGAZING_SPOTS.map(({ id }) => id));

export const stargazingSpots = defineResource({
  slug: "stargazing-spots",
  toolName: "get_stargazing_spots",
  title: "Stargazing spots in Taiwan",
  description:
    "Compares the cloud forecast for tonight and the next two nights at 16 stargazing spots in Taiwan, such as Hehuanshan, Alishan, Tataka and Longpan Park, and tells whether each can be entered at night. Use it for questions such as where to see stars in Taiwan tonight. Light pollution is not compared, and closures can change, so point people to the official page.",
  input: z.strictObject({
    spot: spotIdSchema.optional().describe("Only this place. Returns every place when omitted."),
    lang: commonInput.shape.lang,
  }),
  output: z.object({
    bestSpot: spotIdSchema
      .nullable()
      .describe(
        "Best place for the first night listed, among those normally open at night; null if none is good or worth a try, or without a forecast",
      ),
    accessCheckedOn: z.iso.date().describe("When opening hours and closures were last checked"),
    spots: z.array(
      z.object({
        id: spotIdSchema,
        name: z.string(),
        area: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        elevationMeters: z.number().nullable(),
        access: z
          .enum(["open", "limited"])
          .describe(
            "open: normally open at night, but weather can still close roads; limited: requires an overnight stay, opens only on certain nights, night access is unconfirmed, or the road often closes at night in the current season",
          ),
        notice: z.string().describe("Closures, opening hours and safety"),
        officialUrl: z.url(),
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
    const { spots, best } = await loadSpotNights(new Date());
    const { spots: texts, alerts } = resources[lang]["stargazing-spots"];
    return {
      bestSpot: best?.id ?? null,
      accessCheckedOn: SPOTS_CHECKED_ON,
      spots: spots
        .filter(({ spot }) => id === undefined || spot.id === id)
        .map(({ spot, access, hasAlert, nights }) => ({
          id: spot.id,
          name: texts[spot.id].name,
          area: texts[spot.id].place,
          latitude: spot.latitude,
          longitude: spot.longitude,
          elevationMeters: spot.elevation,
          access,
          notice: hasAlert
            ? `${texts[spot.id].notice} ${alerts[spot.id as AlertSpotId]}`
            : texts[spot.id].notice,
          officialUrl: spot.noticeUrl,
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
