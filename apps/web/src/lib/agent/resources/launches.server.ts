import z from "zod";

import { commonInput, defineResource } from "@/lib/agent/define-resource.server";
import { getLaunchTimePrecision } from "@/lib/launch-time";
import { getLaunchSchedule } from "@/lib/launches.server";

export const launches = defineResource({
  slug: "launches",
  toolName: "get_rocket_launches",
  title: "Rocket launch schedule",
  description:
    "Upcoming rocket launches worldwide with time, rocket, mission, provider and launch site. Use it for the next launch or upcoming launches. Schedules change often, so state updatedAt and check timePrecision before giving a time.",
  input: commonInput,
  output: z.object({
    updatedAt: z.iso.datetime().describe("When the schedule was retrieved from the source"),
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
          time: z.iso
            .datetime()
            .describe("Planned liftoff, meaningful only down to timePrecision; the rest is filler"),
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
  sources: [{ name: "Launch Library 2 by The Space Devs", url: "https://thespacedevs.com/llapi" }],
  async load() {
    const schedule = await getLaunchSchedule(new Date());
    if (!schedule) {
      return null;
    }

    return {
      updatedAt: schedule.updatedAt.toISOString(),
      nextLaunchId: schedule.next?.id ?? null,
      launches: schedule.upcoming.map(({ net, precision, ...launch }) => ({
        ...launch,
        time: net.toISOString(),
        timePrecision: getLaunchTimePrecision(precision),
      })),
    };
  },
});
