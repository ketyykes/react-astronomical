import z from "zod";

import {
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  round,
} from "@/lib/agent/define-resource.server";
import { getIssOrbit } from "@/lib/astronomy/iss-orbit.server";
import { getIssPasses, type IssPassPoint } from "@/lib/astronomy/iss-passes.server";
import { resolveCity } from "@/lib/cities";

const pointSchema = z.object({
  time: z.iso.datetime(),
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

export const iss = defineResource({
  slug: "iss",
  toolName: "get_iss_passes",
  title: "Visible space station passes",
  description:
    "Passes of the International Space Station visible to the naked eye from a city in the next 7 days, with when and where to look. Use it for when the ISS can be seen. An empty list means no visible pass, not missing data. Weather is not included.",
  input: commonInput,
  output: z.object({
    city: citySchema,
    orbitEpoch: z.iso.datetime().describe("Time of the orbital elements used for the prediction"),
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
  sources: [{ name: "Where the ISS at?", url: "https://wheretheiss.at/w/developer" }],
  async load({ city: cityId, lang }) {
    const city = resolveCity(cityId);
    const now = new Date();
    const orbit = await getIssOrbit(now);
    if (!orbit) {
      return null;
    }

    return {
      city: getCityInfo(city, lang),
      orbitEpoch: orbit.epoch.toISOString(),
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
