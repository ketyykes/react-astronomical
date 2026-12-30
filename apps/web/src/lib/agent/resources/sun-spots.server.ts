import z from "zod";

import { commonInput, defineResource, round, timeSchema } from "@/lib/agent/define-resource.server";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { getSpotNotices } from "@/lib/sun-spots/notices";
import { getNextDate, getSighting, SPOTS } from "@/lib/sun-spots/sightings.server";
import { SUN_SPOTS } from "@/lib/sun-spots/sun-spots";
import resources from "@/locales/all.server";

const toIso = (time: number) => new Date(time).toISOString();

export const sunSpots = defineResource({
  slug: "sun-spots",
  toolName: "get_sun_spots",
  title: "Sunrise and sunset spots in Taiwan",
  description:
    "When the Sun can really be seen from popular sunrise and sunset spots in Taiwan, such as Alishan, Hehuanshan, Sun Moon Lake and Gaomei Wetlands, on any date from 1900 to 2100. Unlike ordinary sunrise times, it accounts for the mountains in front, the height of the viewpoint and the curvature of the Earth, so the Sun can appear an hour later than over a flat horizon. Use it for questions such as when sunrise is at Alishan or where to see the first sunrise of the year. Weather, nearby trees and buildings are not included.",
  input: z.strictObject({
    spot: z
      .enum(SUN_SPOTS.map(({ id }) => id))
      .optional()
      .describe("Only this place. Returns every place when omitted."),
    date: z
      .string()
      .refine(isSelectableDate, `Expected YYYY-MM-DD from ${FIRST_DATE} to ${LAST_DATE}`)
      .meta({ format: "date" })
      .optional()
      .describe(
        `Date in Taiwan as YYYY-MM-DD, from ${FIRST_DATE} to ${LAST_DATE}. Defaults to the next sunrise or sunset at each place.`,
      ),
    lang: commonInput.shape.lang,
  }),
  output: z.object({
    spots: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        viewpoint: z
          .string()
          .describe("Where to stand; in the mountains another spot can differ by minutes"),
        kind: z.enum(["sunrise", "sunset"]),
        latitude: z.number(),
        longitude: z.number(),
        elevationMeters: z.number(),
        date: z.iso.date(),
        time: timeSchema.describe(
          "When the Sun first appears above the real skyline (sunrise) or is last seen (sunset), in Taiwan time",
        ),
        azimuthDegrees: z.number().describe("Direction of the Sun at that time: 0 north, 90 east"),
        skylineAltitudeDegrees: z
          .number()
          .describe(
            "How high the skyline is in that direction; negative when looking down at the sea",
          ),
        flatHorizonTime: timeSchema.describe(
          "Ordinary sunrise or sunset at the same place over a flat horizon at sea level",
        ),
        landmark: z
          .string()
          .nullable()
          .describe("Mountain or island right next to the Sun at that time"),
        notices: z
          .array(
            z.object({
              text: z.string(),
              access: z.enum(["open", "limited", "closed"]),
              url: z.url(),
            }),
          )
          .describe(
            "Known closures, traffic rules and opening hours on that date, checked on 2026-12-30 and not exhaustive. closed means the whole place is shut; limited means a permit is needed or it is not open at that hour. Never recommend a closed or limited place",
          ),
      }),
    ),
  }),
  path: "/sun/taiwan",
  getDetailPath: ({ spot }) => (spot ? `/sun/taiwan/${spot}` : undefined),
  sources: [
    {
      name: "Copernicus DEM GLO-30, produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30",
      url: "https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM",
    },
    {
      name: "Alishan Forest Railway: sunrise times at Zhushan (used to check the calculated times)",
      url: "https://afrts.forest.gov.tw/TI01_2.aspx",
    },
    {
      name: "OpenStreetMap contributors (locations)",
      url: "https://www.openstreetmap.org/copyright",
    },
  ],
  load({ spot: id, date, lang }) {
    const now = new Date();
    const texts = resources[lang]["sun-spots"];
    return {
      spots: SPOTS.filter((spot) => id === undefined || spot.id === id).map((spot) => {
        const sighting = getSighting(spot, date ?? getNextDate([spot], now));
        const { name, place } = texts.spots[spot.id];
        return {
          id: spot.id,
          name,
          viewpoint: place,
          kind: spot.kind,
          latitude: spot.latitude,
          longitude: spot.longitude,
          elevationMeters: spot.elevation,
          date: sighting.date,
          // 沒有 city 參數，loadResource 以預設的台北換成當地時間，和這些地點相同
          time: toIso(sighting.time),
          azimuthDegrees: round(sighting.azimuth),
          skylineAltitudeDegrees: round(sighting.altitude, 1),
          flatHorizonTime: toIso(sighting.flatTime),
          landmark: sighting.landmark && texts.landmarks[sighting.landmark],
          notices: getSpotNotices(spot.id, sighting.date).map(({ id, access, source }) => ({
            text: texts.notices[id].text.replaceAll(/<\/?official>/g, ""),
            access,
            url: source,
          })),
        };
      }),
    };
  },
});
