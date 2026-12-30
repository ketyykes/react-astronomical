import z from "zod";

import { commonInput, defineResource, timeSchema } from "@/lib/agent/define-resource.server";
import { toLocalIso } from "@/lib/format-time";
import { getLaunchTimePrecision, hasResult } from "@/lib/launch-time";
import { getLaunchPageUrl, type Launch } from "@/lib/launches";
import { getLaunchSchedule } from "@/lib/launches.server";

// 給使用者直接查詢的網址，不含會隨日期改變的條件；預設也包含最近 24 小時的發射
const UPCOMING_URL = "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=30&mode=normal";

type LaunchResult = "Success" | "Partial Failure" | "Failure" | "Deployed";

function getTime({ net, precision }: Pick<Launch, "net" | "precision">) {
  const timePrecision = getLaunchTimePrecision(precision);
  const hasTime = timePrecision === "exact" || timePrecision === "hour";
  // 只確定到日期時維持世界時，換算後日期可能會變
  return { time: hasTime ? net.toISOString() : toLocalIso(net, "UTC"), timePrecision };
}

export const launches = defineResource({
  slug: "launches",
  toolName: "get_rocket_launches",
  title: "Rocket launch schedule",
  description:
    "Upcoming rocket launches worldwide with time, rocket, mission, provider and launch site. Also has the results of launches in the last 3 days. Use it for the next launch, upcoming launches or whether a recent launch succeeded. Schedules change often, so state updatedAt and check timePrecision before giving a time.",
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
          pageUrl: z
            .url()
            .describe(
              "Page with the latest news for this launch, and webcast links if there is a public webcast",
            ),
          status: z
            .string()
            .describe(
              "Source abbreviation: Go (confirmed), TBC (awaiting confirmation), TBD (only an estimate), Hold, In Flight",
            ),
        }),
      )
      .describe("In time order; launches in flight are included"),
    recentLaunches: z
      .array(
        z.object({
          id: z.string(),
          rocket: z.string(),
          mission: z.string().nullable(),
          provider: z.string(),
          location: z.string(),
          time: timeSchema,
          pageUrl: z.url(),
          timePrecision: z.enum(["exact", "hour", "date", "month", "quarter", "year"]),
          result: z
            .enum(["Success", "Partial Failure", "Failure", "Deployed"])
            .nullable()
            .describe("Null if the launch time has passed but the source has no result yet"),
        }),
      )
      .describe("Launches in the last 3 days, most recent first"),
  }),
  path: "/launches",
  queryHint: `The source limits requests per IP address, so you may be able to query it from your own network now: ${UPCOMING_URL}`,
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
        ...getTime({ net, precision }),
        pageUrl: getLaunchPageUrl(launch.id),
      })),
      recentLaunches: schedule.recent.map((launch) => ({
        id: launch.id,
        rocket: launch.rocket,
        mission: launch.mission,
        provider: launch.provider,
        location: launch.location,
        ...getTime(launch),
        pageUrl: getLaunchPageUrl(launch.id),
        result: hasResult(launch) ? (launch.status as LaunchResult) : null,
      })),
    };
  },
});
