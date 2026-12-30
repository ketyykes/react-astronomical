import z from "zod";

import { commonInput, defineResource } from "@/lib/agent/define-resource.server";
import { getLandingPage } from "@/lib/landings/landing-page.server";

const AGENCIES = {
  ussr: "Soviet Union",
  nasa: "NASA",
  cnsa: "China National Space Administration",
  isro: "Indian Space Research Organisation",
  jaxa: "Japan Aerospace Exploration Agency",
  "intuitive-machines": "Intuitive Machines",
  firefly: "Firefly Aerospace",
  beagle: "Beagle 2 consortium / European Space Agency",
} as const;

// 軌道影像沒有找到登陸器，只有當年公布或推估的位置
const APPROXIMATE_IDS = new Set(["luna-9", "luna-13", "mars-3"]);

export const landingSites = defineResource({
  slug: "landing-sites",
  toolName: "get_landing_sites",
  title: "Landing sites on the Moon and Mars",
  description:
    "Every spacecraft that has made a soft landing on the Moon or on Mars, oldest first: name, date, agency, coordinates, place, outcome and current status, with the source of the coordinates. Crashes and failed attempts are not included. Use it for where a mission landed, how many have landed, who has landed people, or which ones still work. The list is checked by hand on dataDate, so later landings may be missing.",
  input: commonInput.extend({
    body: z.enum(["moon", "mars"]).default("moon").describe("Which world"),
  }),
  output: z.object({
    body: z.enum(["moon", "mars"]),
    dataDate: z.iso.date().describe("When the list was last checked"),
    missions: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          landedOn: z.iso.date().describe("In UTC"),
          agency: z.string(),
          isCrewed: z.boolean(),
          latitude: z.number().describe("Degrees, north positive"),
          longitude: z.number().describe("Degrees, east positive, -180 to 180"),
          isPositionApproximate: z
            .boolean()
            .describe(
              "True if the lander has not been found in orbital images, so the coordinates are only a rough estimate; say so when giving them",
            ),
          place: z.string(),
          outcome: z
            .enum(["completed", "active", "tipped", "silent"])
            .describe(
              "completed: mission over; active: still operating according to the latest report found, see status for its date; tipped: landed but fell over; silent: contact lost almost immediately after landing",
            ),
          summary: z.string(),
          status: z.string(),
          source: z.url().describe("Where the coordinates come from"),
          statusSource: z.url().nullable().describe("Where the status comes from, if listed"),
        }),
      )
      .describe("Oldest first"),
  }),
  path: "/moon-landings",
  getDetailPath: ({ body }) => (body === "mars" ? "/mars-landings" : undefined),
  sources: [
    {
      name: "NASA Space Science Data Coordinated Archive",
      url: "https://nssdc.gsfc.nasa.gov/",
    },
  ],
  load({ body, lang }) {
    const { dataDate, missions } = getLandingPage(body, lang, new Date());
    return {
      body,
      dataDate,
      missions: missions.map((mission) => ({
        id: mission.id,
        name: mission.name,
        landedOn: mission.date,
        agency: AGENCIES[mission.agency],
        isCrewed: mission.isCrewed ?? false,
        latitude: mission.latitude,
        longitude: mission.longitude,
        isPositionApproximate: APPROXIMATE_IDS.has(mission.id),
        place: mission.place,
        outcome: mission.outcome,
        summary: mission.summary,
        status: mission.status,
        source: mission.source,
        statusSource: mission.statusSource ?? null,
      })),
    };
  },
});
