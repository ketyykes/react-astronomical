import z from "zod";

import { commonInput, defineResource, round, timeSchema } from "@/lib/agent/define-resource.server";
import { APPROACHES_URL, getApproachData } from "@/lib/asteroids/approaches.server";
import { isClearOfEarth, LUNAR_DISTANCE_KM } from "@/lib/asteroids/asteroid";

const distanceSchema = z.object({ nominal: z.number(), min: z.number(), max: z.number() });

const toDiameter = (meters: number) => Number(meters.toPrecision(2));

export const asteroids = defineResource({
  slug: "asteroids",
  toolName: "get_asteroid_approaches",
  title: "Asteroids passing close to Earth",
  description:
    "Known asteroids that will pass within 10 lunar distances of Earth in the next 60 days: time of closest approach, distance, speed and estimated size, with uncertainties, from NASA/JPL. Use it for which asteroid is next, how close or how big it is, and whether any of them can hit Earth. If timeUncertaintyMinutes is more than 180, give only an approximate date; if the distance range is wide, give the range. Always describe the size as an estimate. An empty list means none is known, not that none will come.",
  input: commonInput,
  output: z.object({
    updatedAt: timeSchema.describe("When the list was retrieved from the source"),
    noneCanHitEarth: z
      .boolean()
      .describe(
        "True if every asteroid on the list misses Earth by more than 5 standard deviations. This covers only the listed approaches. If false, check https://cneos.jpl.nasa.gov/sentry/ for the impact risk",
      ),
    approaches: z
      .array(
        z.object({
          designation: z.string().describe("Number or provisional designation"),
          name: z.string().describe("Name if it has one, otherwise the provisional designation"),
          closestApproach: timeSchema.describe(
            "Most likely time of closest approach, rounded to the minute",
          ),
          timeUncertaintyMinutes: z
            .number()
            .describe("3-sigma uncertainty of closestApproach, plus or minus"),
          distance: z
            .object({
              lunarDistances: distanceSchema.describe(
                `Multiples of the average distance to the Moon, ${LUNAR_DISTANCE_KM} km`,
              ),
              km: distanceSchema,
            })
            .describe("From the center of Earth; min and max are 3-sigma limits"),
          speedKmPerSecond: z.number().describe("Relative to Earth at closest approach"),
          estimatedDiameterMeters: z
            .object({ min: z.number(), max: z.number() })
            .nullable()
            .describe(
              "Estimated from brightness, assuming an albedo of 0.25 to 0.05; not a measurement. Null if the brightness is unknown",
            ),
        }),
      )
      .describe("In time order; asteroids already past closest approach are left out"),
  }),
  path: "/asteroids",
  queryHint: `The source has a fair use policy (one request at a time, cached results), but you may query it yourself: ${APPROACHES_URL}`,
  sources: [
    {
      name: "NASA/JPL SBDB Close Approach Data API",
      url: "https://ssd-api.jpl.nasa.gov/doc/cad.html",
    },
  ],
  async load() {
    const data = await getApproachData();
    if (!data) {
      return null;
    }

    return {
      updatedAt: data.updatedAt.toISOString(),
      noneCanHitEarth: data.approaches.every(isClearOfEarth),
      approaches: data.approaches.map(
        ({ designation, name, time, distanceKm, diameterMeters, ...approach }) => {
          const convert = (toUnit: (km: number) => number) => ({
            nominal: toUnit(distanceKm.nominal),
            min: toUnit(distanceKm.min),
            max: toUnit(distanceKm.max),
          });
          return {
            designation,
            name,
            closestApproach: time.toISOString(),
            timeUncertaintyMinutes: approach.timeUncertaintyMinutes,
            distance: {
              lunarDistances: convert((km) => round(km / LUNAR_DISTANCE_KM, 3)),
              km: convert(Math.round),
            },
            speedKmPerSecond: round(approach.speedKmPerSecond, 2),
            estimatedDiameterMeters: diameterMeters && {
              min: toDiameter(diameterMeters.min),
              max: toDiameter(diameterMeters.max),
            },
          };
        },
      ),
    };
  },
});
