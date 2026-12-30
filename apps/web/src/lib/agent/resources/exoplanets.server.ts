import z from "zod";

import { commonInput, defineResource } from "@/lib/agent/define-resource.server";
import { DISCOVERY_METHODS } from "@/lib/exoplanets/exoplanets";
import { EXOPLANET_HIGHLIGHTS } from "@/lib/exoplanets/highlights.server";

const planetSchema = z.object({
  name: z.string().describe("Name in the NASA Exoplanet Archive"),
  distanceLightYears: z
    .number()
    .nullable()
    .describe(
      "For five planets (GJ 411 b, HD 95735 c, GJ 273 b, GJ 273 c and Gl 725 B c) it is derived from the parallax because the distance column of the archive disagrees with it; Luhman 16 b has none in the archive and uses a published parallax",
    ),
  radiusEarths: z.number().nullable().describe("Radius, Earth = 1"),
  isRadiusEstimated: z
    .boolean()
    .describe("True if the size was estimated from the mass or a model instead of measured"),
  massEarths: z.number().nullable().describe("Mass, Earth = 1; null unless reliably measured"),
  orbitalPeriodDays: z.number().nullable(),
  starlightEarths: z.number().nullable().describe("Light received from its star, Earth = 1"),
  discoveryYear: z.number(),
  discoveryMethod: z.string(),
  isControversial: z.boolean().describe("True if some studies doubt that it is a planet"),
});

const { date, total, nearest, similar, planets } = EXOPLANET_HIGHLIGHTS;

function getPlanets(ids: string[]): z.input<typeof planetSchema>[] {
  return ids.map((id) => {
    const planet = planets.find((item) => item.id === id)!;
    return {
      name: planet.name,
      distanceLightYears: planet.distance,
      radiusEarths: planet.radius,
      isRadiusEstimated: planet.isRadiusEstimated,
      massEarths: planet.mass,
      orbitalPeriodDays: planet.period,
      starlightEarths: planet.starlight,
      discoveryYear: planet.year,
      discoveryMethod: DISCOVERY_METHODS[planet.method],
      isControversial: planet.isControversial,
    };
  });
}

export const exoplanets = defineResource({
  slug: "exoplanets",
  toolName: "get_exoplanets",
  title: "Planets outside the solar system",
  description:
    "How many exoplanets are confirmed, the ones nearest to Earth, and the ones closest to Earth in both size and starlight, from the NASA Exoplanet Archive. Use it for the number of known exoplanets, the nearest exoplanet, or Earth-like planets. Similar size and starlight do not mean that a planet has air, water or life: say that this is unknown. Candidates that are not confirmed are not counted. For any other planet, query the archive.",
  input: commonInput,
  output: z.object({
    dataDate: z.iso.date().describe("When the archive was read"),
    confirmedTotal: z
      .number()
      .describe(
        "Includes a few planets that some studies doubt but the archive still lists as confirmed",
      ),
    nearest: z
      .array(planetSchema)
      .describe(
        "The 10 nearest and any at the same distance as the tenth, nearest first; not a complete list",
      ),
    similarToEarth: z
      .array(planetSchema)
      .describe(
        "Measured size 0.8 to 1.25 times Earth and starlight between that of Mars and Venus; nearest first",
      ),
  }),
  path: "/exoplanets",
  sources: [{ name: "NASA Exoplanet Archive", url: "https://exoplanetarchive.ipac.caltech.edu/" }],
  load: () => ({
    dataDate: date,
    confirmedTotal: total,
    nearest: getPlanets(nearest),
    similarToEarth: getPlanets(similar),
  }),
});
