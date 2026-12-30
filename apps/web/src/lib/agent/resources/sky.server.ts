import z from "zod";

import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  HYG_CATALOG,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { getChartTime } from "@/lib/astronomy/sky-chart.server";
import { getBodyPosition, getMoonLight, type StarData } from "@/lib/astronomy/sky-frame";
import { createSkyFrame } from "@/lib/astronomy/sky-frame.server";
import {
  DEFAULT_SKY_TIME,
  getNoonToNoon,
  toInstant,
  toLocalMoment,
} from "@/lib/astronomy/sky-time";
import {
  getSkyItems,
  getSkyLight,
  getSkyView,
  isHighEnough,
  isMoonUp,
  type SkyItem,
} from "@/lib/astronomy/sky-view";
import starData from "@/lib/astronomy/star-data.json";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

const position = {
  altitudeDegrees: z.number().describe("Height above the horizon, without refraction"),
  azimuthDegrees: z.number().describe("Direction: 0 north, 90 east, 180 south, 270 west"),
};

const itemSchema = z.object({
  id: z.string(),
  name: z.string(),
  ...position,
  isHighEnough: z
    .boolean()
    .describe(
      "At least 10 degrees up (20 for the middle of a constellation); lower ones are easily hidden and dimmed by the air",
    ),
});

function toItem(item: SkyItem, name: string): z.input<typeof itemSchema> {
  return {
    id: item.id,
    name,
    altitudeDegrees: round(item.altitude),
    azimuthDegrees: round(item.azimuth) % 360,
    isHighEnough: isHighEnough(item),
  };
}

export const sky = defineResource({
  slug: "sky",
  toolName: "get_sky_at",
  title: "The sky at a given time",
  description:
    "Which naked-eye planets, bright stars and major constellations are above the horizon of a city at a given date and time from 1900 to 2100, with altitude and direction, whether the Moon is up, and how dark the sky is. Use it for questions such as what can be seen at 9 pm next Saturday or what is the bright star in the south. Positions are geometric: weather, light pollution and terrain are not included, and nothing but the Moon and the brightest planets can be seen while light is day or bright.",
  input: commonInput
    .extend({
      date: z
        .string()
        .refine(isSelectableDate, `Expected YYYY-MM-DD from ${FIRST_DATE} to ${LAST_DATE}`)
        .meta({ format: "date" })
        .optional()
        .describe(
          `Local date as YYYY-MM-DD, from ${FIRST_DATE} to ${LAST_DATE}. Without a date the result is for now, or for the coming evening if it is still light.`,
        ),
      time: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:MM from 00:00 to 23:59")
        .optional()
        .describe(
          `Local time as HH:MM on that date, 24-hour clock. Needs a date. Defaults to ${DEFAULT_SKY_TIME}.`,
        ),
    })
    .refine(({ date, time }) => time === undefined || date !== undefined, {
      message: "time needs a date",
      path: ["time"],
    }),
  output: z.object({
    city: citySchema,
    time: timeSchema,
    light: z
      .enum(["day", "bright", "dusk", "dark", "night"])
      .describe(
        "day: Sun up; bright: Sun less than 6 degrees below the horizon; dusk: dark enough for planets and the brightest stars; dark: Sun 12 to 18 degrees below; night: fully dark",
      ),
    sunAltitudeDegrees: z.number(),
    moon: z.object({
      isAboveHorizon: z.boolean(),
      ...position,
      illuminationFraction: z.number().describe("Lit fraction of the disc, 0 to 1"),
    }),
    planets: z.array(itemSchema).describe("Naked-eye planets above the horizon, highest first"),
    stars: z.array(itemSchema).describe("Named bright stars above the horizon, highest first"),
    brightest: z
      .array(z.object({ id: z.string(), name: z.string(), magnitude: z.number(), ...position }))
      .describe(
        "Up to five planets and stars that look brightest at least 10 degrees up, brightest first, allowing for dimming near the horizon; magnitude is without that dimming. Empty while light is day or bright",
      ),
    constellations: z
      .array(itemSchema)
      .describe(
        "The 29 labelled constellations whose middle is above the horizon, highest first; use get_constellations for details",
      ),
  }),
  path: "/sky",
  sources: [
    ASTRONOMY_ENGINE,
    { name: "d3-celestial (BSD-3-Clause)", url: "https://github.com/ofrohn/d3-celestial" },
    HYG_CATALOG,
    {
      name: "ICQ: Magnitude corrections for atmospheric extinction",
      url: "https://www.icq.eps.harvard.edu/ICQExtinct.html",
    },
  ],
  load({ city: cityId, lang, date, time: clock = DEFAULT_SKY_TIME }) {
    const city = resolveCity(cityId);
    const time =
      date === undefined
        ? getChartTime(new Date(), city).time.getTime()
        : toInstant({ date, time: clock }, city.timeZone);
    const { start, end } = getNoonToNoon(toLocalMoment(time, city.timeZone), city.timeZone);
    const frame = createSkyFrame(start, end, city);
    const items = getSkyItems(starData as unknown as StarData, frame, time).filter(
      ({ altitude }) => altitude >= 0,
    );
    const moon = getBodyPosition(frame, "moon", time);
    const { planets, stars, constellations } = resources[lang].sky;

    return {
      city: getCityInfo(city, lang),
      time: new Date(time).toISOString(),
      light: getSkyLight(frame, time),
      sunAltitudeDegrees: round(getBodyPosition(frame, "sun", time).altitude),
      moon: {
        isAboveHorizon: isMoonUp(frame, time),
        altitudeDegrees: round(moon.altitude),
        azimuthDegrees: round(moon.azimuth) % 360,
        illuminationFraction: round(getMoonLight(frame, time).illumination, 3),
      },
      planets: items.flatMap((item) =>
        item.kind === "planet" ? toItem(item, planets[item.id]) : [],
      ),
      stars: items.flatMap((item) => (item.kind === "star" ? toItem(item, stars[item.id]) : [])),
      brightest: getSkyView(starData as unknown as StarData, frame, time).brightest.map((item) => ({
        id: item.id,
        name: item.kind === "planet" ? planets[item.id] : stars[item.id],
        magnitude: round(item.magnitude, 2),
        altitudeDegrees: round(item.altitude),
        azimuthDegrees: round(item.azimuth) % 360,
      })),
      constellations: items.flatMap((item) =>
        item.kind === "constellation" ? toItem(item, constellations[item.id]) : [],
      ),
    };
  },
});
