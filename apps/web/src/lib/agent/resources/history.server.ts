import z from "zod";

import { localizePath, type Locale } from "@/i18n/config";
import { commonInput, defineResource } from "@/lib/agent/define-resource.server";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import { type Anniversary, getHistoryOn } from "@/lib/history/history.server";

/** MM-DD，包含 2 月 29 日 */
function isMonthDay(value: string): boolean {
  if (!/^\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`2000-${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(5, 10) === value;
}

const monthDaySchema = z.string().describe("Month and day as MM-DD");

const eventSchema = z.object({
  id: z.string(),
  date: z.iso.date().describe("When it happened, in UTC"),
  title: z.string(),
  description: z.string(),
  yearsAgo: z.number().describe("Which anniversary falls on that day in the year at hand"),
  source: z.url().describe("Where the date and the facts can be checked"),
  relatedPath: z.string().optional().describe("Path of a related page on this website"),
});

function getEventInfo(event: Anniversary, lang: Locale): z.input<typeof eventSchema> {
  return {
    id: event.id,
    date: event.date,
    ...event.text[lang],
    yearsAgo: event.years,
    source: event.source,
    relatedPath: event.path && localizePath(event.path, lang),
  };
}

export const history = defineResource({
  slug: "history",
  toolName: "get_space_history",
  title: "This day in space history",
  description:
    "Milestones of space exploration and astronomy that happened on a given month and day, with year, description and source: first flights, Moon and planet landings, space stations, telescopes, discoveries and accidents. Use it for what happened on this day in space or for space anniversaries. The list is a selection, so an empty result only means that nothing is listed for that day; next then gives the following day that has events.",
  input: commonInput.extend({
    // 日期無效時要回報錯誤，不可默默改用今天
    date: z
      .string()
      .refine(isMonthDay, "Expected month and day as MM-DD, for example 07-20")
      .optional()
      .describe("Month and day as MM-DD, without a year. Defaults to today in the city."),
  }),
  output: z.object({
    date: monthDaySchema,
    events: z.array(eventSchema).describe("Earliest first; empty when nothing is listed"),
    next: z
      .object({
        date: monthDaySchema,
        daysAfter: z.number().describe("Days from date to this day"),
        events: z.array(eventSchema),
      })
      .describe("The following day that has events; can be in the next year"),
  }),
  path: "/history",
  // 引用時直接連到當天的第一則
  getDetailPath({ date, city }) {
    const [first] = getEvents(date, city).events;
    return first && `/history#${first.id}`;
  },
  sources: [
    { name: "NASA", url: "https://www.nasa.gov/" },
    { name: "Wikipedia", url: "https://en.wikipedia.org/" },
  ],
  load({ date, city, lang }) {
    const { date: day, events, next } = getEvents(date, city);

    return {
      date: day.slice(5),
      events: events.map((event) => getEventInfo(event, lang)),
      next: {
        date: next.date.slice(5),
        daysAfter: next.days,
        events: next.events.map((event) => getEventInfo(event, lang)),
      },
    };
  },
});

/** 指定月日的大事，沒有指定時是所選城市的今天；年數以該城市的今年計算 */
function getEvents(monthDay: string | undefined, city: string) {
  const today = getLocalDate(new Date(), resolveCity(city).timeZone);
  return getHistoryOn(monthDay ?? today.slice(5), Number(today.slice(0, 4)));
}
