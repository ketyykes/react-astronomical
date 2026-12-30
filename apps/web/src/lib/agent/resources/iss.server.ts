import i18next from "i18next";
import z from "zod";

import {
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { getStationOrbit } from "@/lib/astronomy/iss-orbit.server";
import { getIssPasses, type IssPassPoint } from "@/lib/astronomy/iss-passes.server";
import { getIssPosition } from "@/lib/astronomy/iss-track";
import { getIssTrack } from "@/lib/astronomy/iss-track.server";
import { STATION_IDS, STATION_PATHS } from "@/lib/astronomy/station";
import { resolveCity } from "@/lib/cities";
import { getRegionCode, getRegionName } from "@/lib/world/region";
import resources from "@/locales/all.server";

const i18n = i18next.createInstance();
void i18n.init({ resources, initAsync: false });

const pointSchema = z.object({
  time: timeSchema,
  altitudeDegrees: z.number().describe("Height above the horizon"),
  azimuthDegrees: z.number().describe("0 north, 90 east"),
});

const reasonSchema = z.enum(["horizon", "shadow", "twilight"]);

function toPoint({ time, altitude, azimuth }: IssPassPoint): z.input<typeof pointSchema> {
  return {
    time: time.toISOString(),
    altitudeDegrees: round(altitude, 1),
    azimuthDegrees: round(azimuth, 1),
  };
}

const SOURCES = {
  iss: { name: "Where the ISS at?", url: "https://wheretheiss.at/w/developer" },
  tiangong: { name: "TLE API", url: "https://tle.ivanstanojevic.me/" },
};

export const iss = defineResource({
  slug: "iss",
  toolName: "get_iss_passes",
  title: "Visible space station passes",
  description:
    "Passes of the International Space Station or China's Tiangong space station visible to the naked eye from a city in the next 7 days, with when and where to look, plus where the station is now. Use it for when a space station can be seen or what it is flying over. An empty list means no visible pass, not missing data. Weather is not included.",
  input: commonInput.extend({
    station: z
      .enum(STATION_IDS)
      .default("iss")
      .describe("Which station: iss (International Space Station) or tiangong (China)"),
  }),
  output: z.object({
    station: z.enum(STATION_IDS),
    city: citySchema,
    orbitEpoch: timeSchema.describe("Time of the orbital elements used for the prediction"),
    currentPosition: z
      .object({
        asOf: timeSchema.describe(
          "Time of this position. Responses may be cached for up to 5 minutes, in which the station travels about 2300 km, so report the position as of this time",
        ),
        latitude: z.number().describe("Degrees, north positive"),
        longitude: z.number().describe("Degrees, east positive"),
        altitudeKm: z.number(),
        speedKmh: z.number(),
        isSunlit: z.boolean().describe("False while the station is in Earth's shadow"),
        region: z.string().describe("Country or sea below the station, accurate to about 200 km"),
      })
      .describe("Where the station is, the same for every city"),
    passes: z
      .array(
        z.object({
          start: pointSchema.describe("When the station becomes visible"),
          startReason: reasonSchema.describe(
            "Why it becomes visible here: horizon (climbs above 10 degrees), shadow (leaves Earth's shadow) or twilight (the sky gets dark enough)",
          ),
          peak: pointSchema.describe(
            "Highest point while the station is visible, not necessarily the highest point of the whole pass",
          ),
          end: pointSchema.describe("When it stops being visible"),
          endReason: reasonSchema.describe(
            "Why it stops being visible here: horizon (sinks below 10 degrees), shadow (enters Earth's shadow) or twilight (the sky gets too bright)",
          ),
        }),
      )
      .describe("In time order, including a pass in progress"),
  }),
  path: "/iss",
  getDetailPath: ({ station }) => STATION_PATHS[station],
  queryHint:
    "For the current position of the ISS only, not passes, you can query the source directly: https://api.wheretheiss.at/v1/satellites/25544. For Tiangong, the source only has orbital elements: https://tle.ivanstanojevic.me/api/tle/54216",
  sources: Object.values(SOURCES),
  getSources: ({ station }) => [SOURCES[station]],
  async load({ city: cityId, lang, station }) {
    const city = resolveCity(cityId);
    const now = new Date();
    const orbit = await getStationOrbit(station, now);
    if (!orbit) {
      return null;
    }
    const { latitude, longitude, altitudeKm, speedKmh, isSunlit } = getIssPosition(
      getIssTrack(now, orbit),
      now.getTime(),
    );

    return {
      station,
      city: getCityInfo(city, lang),
      orbitEpoch: orbit.epoch.toISOString(),
      currentPosition: {
        asOf: now.toISOString(),
        latitude: round(latitude, 2),
        longitude: round(longitude, 2),
        altitudeKm: round(altitudeKm),
        speedKmh: round(speedKmh),
        isSunlit,
        region: getRegionName(
          i18n.getFixedT(lang, "regions"),
          getRegionCode(latitude, longitude),
          lang,
        ),
      },
      passes: getIssPasses(now, city, orbit).map((pass) => ({
        start: toPoint(pass.start),
        startReason: pass.startReason,
        peak: toPoint(pass.peak),
        end: toPoint(pass.end),
        endReason: pass.endReason,
      })),
    };
  },
});
