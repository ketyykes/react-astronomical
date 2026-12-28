import z from "zod";

import { commonInput, defineResource, timeSchema } from "@/lib/agent/define-resource.server";
import { toLocalIso } from "@/lib/format-time";
import { getLaunchTimePrecision } from "@/lib/launch-time";
import { LAUNCHES_URL } from "@/lib/launches";
import { getLaunchSchedule } from "@/lib/launches.server";

export const launches = defineResource({
  slug: "launches",
  toolName: "get_rocket_launches",
  title: "Rocket launch schedule",
  description:
    "Upcoming rocket launches worldwide with time, rocket, mission, provider and launch site. Use it for the next launch or upcoming launches. Schedules change often, so state updatedAt and check timePrecision before giving a time.",
  input: commonInput,
  output: z.object({
    updatedAt: timeSchema.describe("When the schedule was retrieved from the source"),
    nextLaunchId: z
      .string()
      .nullable()
      .describe("The next launch that has not lifted off; null if none has a firm date"),
    launches: z
      .array(
        z.object({
          id: z.string(),
          rocket: z.string(),
          mission: z.string().nullable(),
          missionDescription: z.string().nullable(),
          orbit: z.string().nullable().describe("Abbreviation such as LEO, SSO or GTO"),
          provider: z.string(),
          location: z.string(),
          time: timeSchema.describe(
            "Planned liftoff, meaningful only down to timePrecision; the rest is filler. In local time if timePrecision is exact or hour, otherwise in UTC because only the UTC date is known",
          ),
          timePrecision: z.enum(["exact", "hour", "date", "month", "quarter", "year"]),
          status: z
            .string()
            .describe(
              "Source abbreviation: Go (confirmed), TBC (awaiting confirmation), TBD (only an estimate), Hold, In Flight",
            ),
        }),
      )
      .describe("In time order; launches in flight are included"),
  }),
  path: "/launches",
  queryHint: `The source limits requests per IP address, so you may be able to query it from your own network now: ${LAUNCHES_URL}`,
  sources: [{ name: "Launch Library 2 by The Space Devs", url: "https://thespacedevs.com/llapi" }],
  async load() {
    const schedule = await getLaunchSchedule(new Date());
    if (!schedule) {
      return null;
    }

    return {
      updatedAt: schedule.updatedAt.toISOString(),
      nextLaunchId: schedule.next?.id ?? null,
      launches: schedule.upcoming.map(({ net, precision, ...launch }) => {
        const timePrecision = getLaunchTimePrecision(precision);
        const hasTime = timePrecision === "exact" || timePrecision === "hour";
        return {
          ...launch,
          // 只確定到日期時維持世界時，換算後日期可能會變
          time: hasTime ? net.toISOString() : toLocalIso(net, "UTC"),
          timePrecision,
        };
      }),
    };
  },
});
