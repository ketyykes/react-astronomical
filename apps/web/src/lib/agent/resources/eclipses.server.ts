import z from "zod";

import type { Locale } from "@/i18n/config";
import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  round,
  timeSchema,
} from "@/lib/agent/define-resource.server";
import {
  type CentralEclipse,
  getNextCentralEclipses,
} from "@/lib/astronomy/central-eclipses.server";
import type { Eclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getLocalEclipse } from "@/lib/astronomy/eclipse-simulation.server";
import {
  getNextVisibleLunarEclipse,
  getNextVisibleSolarEclipse,
  getUpcomingEclipses,
} from "@/lib/astronomy/eclipses.server";
import { resolveCity, type CityId } from "@/lib/cities";
import { getBestTime, getFullSeconds, type EclipseType } from "@/lib/eclipse-format";
import { getPathRegions } from "@/lib/eclipse-map/eclipse-regions";
import resources from "@/locales/all.server";

const kindSchema = z.enum(["total", "annular", "hybrid", "partial", "penumbral"]);

const eclipseSchema = z.object({
  id: z.string().describe("Also the slug of the web page at /eclipses/{id}"),
  type: z.enum(["solar", "lunar"]),
  kind: kindSchema.describe("Kind for the whole Earth"),
  name: z.string(),
  greatestTime: timeSchema.describe("Moment of greatest eclipse for the whole Earth"),
  pathRegions: z
    .string()
    .nullable()
    .describe(
      "Countries and seas crossed by the path of totality or annularity, from start to end; null for partial solar eclipses and lunar eclipses",
    ),
  localView: z
    .object({
      kind: kindSchema.describe("Kind seen from the city, which can differ from the global kind"),
      name: z.string(),
      bestTime: timeSchema.describe("When the most is covered as seen from the city"),
      coveredFraction: z
        .number()
        .describe(
          "Largest covered fraction seen from the city, 0 to 1: area of the Sun hidden by the Moon, or of the Moon inside Earth's umbra",
        ),
      fullPhaseSeconds: z
        .number()
        .describe(
          "How long totality or the annular phase is visible from the city; 0 if it is not",
        ),
      visibleFrom: timeSchema,
      visibleUntil: timeSchema,
    })
    .nullable()
    .describe(
      "What the city sees; null if it cannot be seen from the city (below the horizon, or outside the area where the solar eclipse is visible)",
    ),
});

const centralSchema = z
  .object({
    time: timeSchema.describe("Maximum eclipse in the city"),
    isCertain: z
      .boolean()
      .describe(
        "False if the city is so close to the edge of the path that it depends on Earth's future rotation",
      ),
    id: z.string().nullable().describe("Id of the eclipse; null after 2050"),
  })
  .nullable()
  .describe("Null if there is none before 2200");

const toCentral = (eclipse: CentralEclipse | null) =>
  eclipse && { time: eclipse.time.toISOString(), isCertain: eclipse.isCertain, id: eclipse.slug };

export function getEclipseName({ type, kind }: EclipseType, lang: Locale): string {
  const { solar, lunar } = resources[lang].eclipses;
  return type === "solar" ? solar[kind] : lunar[kind];
}

function getLocalView(eclipse: Eclipse, cityId: CityId, lang: Locale) {
  const view = eclipse.cities[cityId];
  if (!view) {
    return null;
  }
  const local = getLocalEclipse(eclipse, cityId);
  const fullPhase = eclipse.type === "solar" ? eclipse.cities[cityId]! : eclipse.contacts;

  return {
    kind: local.kind,
    name: getEclipseName(local, lang),
    bestTime: getBestTime(eclipse, cityId).toISOString(),
    coveredFraction: round(local.obscuration, 3),
    fullPhaseSeconds: round(getFullSeconds(fullPhase, view)),
    visibleFrom: view.visibleBegin,
    visibleUntil: view.visibleEnd,
  };
}

function toItem(eclipse: Eclipse, cityId: CityId, lang: Locale): z.input<typeof eclipseSchema> {
  return {
    id: eclipse.slug,
    type: eclipse.type,
    kind: eclipse.kind,
    name: getEclipseName(eclipse, lang),
    greatestTime: eclipse.peak,
    pathRegions: getPathRegions(eclipse.slug, lang),
    localView: getLocalView(eclipse, cityId, lang),
  };
}

export const eclipses = defineResource({
  slug: "eclipses",
  toolName: "get_eclipses",
  title: "Solar and lunar eclipses",
  description:
    "The next solar and lunar eclipse visible from a city, plus every eclipse worldwide in the next 10 years with what that city sees. Also gives the next total and annular solar eclipse that city can see before the year 2200. Use it for eclipse dates, times, coverage and visibility.",
  input: commonInput,
  output: z.object({
    city: citySchema,
    nextVisibleSolar: eclipseSchema.nullable().describe("Null if there is none through 2050"),
    nextVisibleLunar: eclipseSchema
      .nullable()
      .describe("Penumbral eclipses are skipped; null if there is none through 2050"),
    nextTotalSolar: centralSchema.describe("Next total solar eclipse visible as total"),
    nextAnnularSolar: centralSchema.describe("Next annular solar eclipse visible as annular"),
    upcoming: z.array(eclipseSchema).describe("All eclipses in the next 10 years, in time order"),
  }),
  path: "/eclipses",
  sources: [ASTRONOMY_ENGINE],
  load({ city: cityId, lang }) {
    const city = resolveCity(cityId);
    const now = new Date();
    const central = getNextCentralEclipses(now, city);
    const solar = getNextVisibleSolarEclipse(now, cityId);
    const lunar = getNextVisibleLunarEclipse(now, cityId);

    return {
      city: getCityInfo(city, lang),
      nextVisibleSolar: solar && toItem(solar, cityId, lang),
      nextVisibleLunar: lunar && toItem(lunar, cityId, lang),
      nextTotalSolar: toCentral(central.total),
      nextAnnularSolar: toCentral(central.annular),
      upcoming: getUpcomingEclipses(now, cityId).map((eclipse) => toItem(eclipse, cityId, lang)),
    };
  },
});
