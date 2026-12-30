import type zhTW from "../zh-TW/history";

export default {
  meta: {
    title: "This day in space history: what happened today",
    description:
      "What happened on this day in space history? See which Moon landing, launch or discovery has its anniversary today, going by the date in your city, or browse events through the whole year, each with a source.",
  },
  name: "This day in space history",
  title: "This day in space history",
  cityLabel: "Use the date in",
  link: "See what happened on this day in space history",
  answer: {
    event_one: "On this day in {{year}}, {{count}} year ago: <event>{{title}}</event>.",
    event_other: "On this day in {{year}}, {{count}} years ago: <event>{{title}}</event>.",
    none: "Nothing is listed for {{date}}. The next entry is in {{days}} days, on {{next}}:",
    noneUntilTomorrow: "Nothing is listed for {{date}}. The next entry is tomorrow, {{next}}:",
    previous: "The last entry was {{days}} days ago, {{previous}}:",
    yesterday: "The last entry was yesterday, {{previous}}:",
    next: "<event>{{title}}</event> ({{year}}).",
  },
  list: {
    title: "The whole year",
    note: "All dates are in Universal Time (UTC), and when a date differs from the one usually given, the description says so. The list covers milestones in space exploration and major discoveries, not every launch.",
    months: "Months",
    today: "Today",
    next: "Next",
    source: "Source: ",
    wikipedia: "Wikipedia",
    related: "On this site: ",
  },
} satisfies typeof zhTW;
