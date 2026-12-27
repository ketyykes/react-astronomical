import z from "zod";

import type { Locale } from "@/i18n/config";
import {
  ASTRONOMY_ENGINE,
  citySchema,
  commonInput,
  defineResource,
  getCityInfo,
  round,
} from "@/lib/agent/define-resource.server";
import type { Eclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getLocalEclipse } from "@/lib/astronomy/eclipse-simulation.server";
import {
  getEclipses,
  getNextVisibleLunarEclipse,
  getNextVisibleSolarEclipse,
} from "@/lib/astronomy/eclipses.server";
import { resolveCity, type CityId } from "@/lib/cities";
import { getBestTime, getFullSeconds, type EclipseType } from "@/lib/eclipse-format";
import resources from "@/locales";

const DAY = 86_400_000;
const LIST_YEARS = 10;

const eclipseSchema = z.object({
  id: z.string().describe("Also the slug of the web page at /eclipses/{id}"),
  type: z.enum(["solar", "lunar"]),
  kind: z
    .string()
    .describe("Kind for the whole Earth: total, annular, hybrid, partial or penumbral"),
  name: z.string(),
  greatestTime: z.iso.datetime().describe("Moment of greatest eclipse for the whole Earth"),
  localView: z
    .object({
      kind: z.string().describe("Kind seen from the city, which can differ from the global kind"),
      name: z.string(),
      bestTime: z.iso.datetime().describe("When the most is covered as seen from the city"),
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
      visibleFrom: z.iso.datetime(),
      visibleUntil: z.iso.datetime(),
    })
    .nullable()
    .describe("What the city sees; null if the eclipse is below the horizon there"),
});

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
    localView: getLocalView(eclipse, cityId, lang),
  };
}

export const eclipses = defineResource({
  slug: "eclipses",
  toolName: "get_eclipses",
  title: "Solar and lunar eclipses",
  description:
    "The next solar and lunar eclipse visible from a city, plus every eclipse worldwide in the next 10 years with what that city sees. Use it for eclipse dates, times, coverage and visibility.",
  input: commonInput,
  output: z.object({
    city: citySchema,
    nextVisibleSolar: eclipseSchema.nullable().describe("Null if there is none through 2050"),
    nextVisibleLunar: eclipseSchema
      .nullable()
      .describe("Penumbral eclipses are skipped; null if there is none through 2050"),
    upcoming: z.array(eclipseSchema).describe("All eclipses in the next 10 years, in time order"),
  }),
  path: "/eclipses",
  sources: [ASTRONOMY_ENGINE],
  load({ city: cityId, lang }) {
    const city = resolveCity(cityId);
    const now = new Date();
    const until = new Date(now);
    until.setUTCFullYear(until.getUTCFullYear() + LIST_YEARS);

    const solar = getNextVisibleSolarEclipse(now, cityId);
    const lunar = getNextVisibleLunarEclipse(now, cityId);
    // 往前多取一天，才會包含食甚已過但在該城市尚未結束的那一次
    const upcoming = getEclipses(new Date(now.getTime() - DAY), until).filter(
      (eclipse) => Date.parse(eclipse.cities[cityId]?.visibleEnd ?? eclipse.peak) > now.getTime(),
    );

    return {
      city: getCityInfo(city, lang),
      nextVisibleSolar: solar && toItem(solar, cityId, lang),
      nextVisibleLunar: lunar && toItem(lunar, cityId, lang),
      upcoming: upcoming.map((eclipse) => toItem(eclipse, cityId, lang)),
    };
  },
});
