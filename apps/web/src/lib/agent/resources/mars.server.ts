import z from "zod";

import {
  ASTRONOMY_ENGINE,
  commonInput,
  constellationSchema,
  defineResource,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import { getLaunchWindows, getMarsStatus, getNextOppositions } from "@/lib/astronomy/mars.server";
import resources from "@/locales/all.server";

type ConstellationKey = keyof (typeof resources)["zh-TW"]["mars"]["constellations"];

const OPPOSITION_COUNT = 5;
const WINDOW_COUNT = 4;

const appearance = {
  distanceKm: z.number().describe("From Earth"),
  magnitude: z.number().describe("Apparent magnitude; lower is brighter"),
  angularDiameterArcseconds: z.number(),
};

function getAppearance(mars: {
  distanceKm: number;
  magnitude: number;
  angularDiameterArcsec: number;
}) {
  return {
    distanceKm: round(mars.distanceKm),
    magnitude: round(mars.magnitude, 1),
    angularDiameterArcseconds: round(mars.angularDiameterArcsec, 1),
  };
}

export const mars = defineResource({
  slug: "mars",
  toolName: "get_mars",
  title: "Mars",
  description:
    "Distance and brightness of Mars right now, its next oppositions and the next launch windows from Earth. Use it for how far Mars is, when it is best seen, or when spacecraft can leave for Mars.",
  input: commonInput,
  output: z.object({
    now: z.object({
      ...appearance,
      signalTimeSeconds: z.number().describe("One-way travel time of light or radio from Earth"),
      constellation: constellationSchema,
    }),
    nextOppositions: z
      .array(z.object({ time: timeSchema, ...appearance }))
      .describe("When Mars is closest, brightest and up all night, about every 26 months"),
    nextLaunchWindows: z
      .array(
        z.object({
          departureDate: z.iso.date(),
          arrivalDate: z.iso.date(),
          flightDays: z.number(),
        }),
      )
      .describe(
        "Ideal estimates from Hohmann transfers; real missions usually differ by a few weeks, in some years by two or three months",
      ),
  }),
  path: "/mars",
  sources: [ASTRONOMY_ENGINE],
  load({ lang }) {
    const now = new Date();
    const status = getMarsStatus(now);

    return {
      now: {
        ...getAppearance(status),
        signalTimeSeconds: round(status.lightTimeSeconds),
        constellation: {
          id: status.constellation,
          name: resources[lang].mars.constellations[status.constellation as ConstellationKey],
        },
      },
      nextOppositions: getNextOppositions(now, OPPOSITION_COUNT).map((opposition) => ({
        time: opposition.time.toISOString(),
        ...getAppearance(opposition),
      })),
      nextLaunchWindows: getLaunchWindows(now, WINDOW_COUNT).map(
        ({ date, arrival, flightDays }) => ({
          departureDate: date.toISOString().slice(0, 10),
          arrivalDate: arrival.toISOString().slice(0, 10),
          flightDays,
        }),
      ),
    };
  },
});
