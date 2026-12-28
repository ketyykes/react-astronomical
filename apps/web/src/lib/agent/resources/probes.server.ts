import z from "zod";

import {
  ASTRONOMY_ENGINE,
  commonInput,
  constellationSchema,
  defineResource,
  round,
} from "@/lib/agent/define-resource.server";
import { getProbeStatuses } from "@/lib/astronomy/probes.server";
import resources from "@/locales/all.server";

type ConstellationKey = keyof (typeof resources)["zh-TW"]["probes"]["constellations"];

export const probes = defineResource({
  slug: "probes",
  toolName: "get_deep_space_probes",
  title: "Deep space probes",
  description:
    "Current distance, one-way signal time and speed of Voyager 1, Voyager 2, Pioneer 10, Pioneer 11 and New Horizons. Use it for where these probes are now or how far they have travelled. Positions are interpolated from JPL data, not live telemetry.",
  input: commonInput,
  output: z.object({
    probes: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          distanceFromEarthKm: z.number(),
          distanceFromSunKm: z.number(),
          signalTimeSeconds: z
            .number()
            .describe("One-way travel time of a radio signal from Earth"),
          speedKmPerSecond: z.number().describe("Relative to the Sun"),
          constellation: constellationSchema.describe("Where the probe appears as seen from Earth"),
        }),
      )
      .describe("Farthest from Earth first"),
  }),
  path: "/probes",
  sources: [
    { name: "NASA JPL Horizons", url: "https://ssd.jpl.nasa.gov/horizons/" },
    ASTRONOMY_ENGINE,
  ],
  load({ lang }) {
    const locale = resources[lang].probes;

    return {
      probes: getProbeStatuses(new Date()).map((probe) => ({
        id: probe.id,
        name: locale.probes[probe.id],
        distanceFromEarthKm: round(probe.earthDistanceKm),
        distanceFromSunKm: round(probe.sunDistanceKm),
        signalTimeSeconds: round(probe.lightTimeSeconds),
        speedKmPerSecond: round(probe.speedKmS, 2),
        constellation: {
          id: probe.constellation,
          name: locale.constellations[probe.constellation as ConstellationKey],
        },
      })),
    };
  },
});
