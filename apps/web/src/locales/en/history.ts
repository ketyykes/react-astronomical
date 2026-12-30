import type zhTW from "../zh-TW/history";

export default {
  meta: {
    title: "This day in space history: what happened today",
    description:
      "What happened on this day in space history? See which Moon landing, launch or discovery has its anniversary today, going by the date in your city, or browse events through the whole year, each with a source.",
  },
  name: "This day in space history",
  title: "This day in space history",
  dayTitle: "{{date}} in space history",
  controls: {
    label: "Choose a date",
    date: "Go to a date",
    previous: "Previous day",
    next: "Next day",
    current: "Today",
    submit: "Go",
  },
  cityLabel: "Use the date in",
  link: "See what happened on this day in space history",
  answer: {
    event_one: "On this day in {{year}}, {{count}} year ago: <event>{{title}}</event>.",
    event_other: "On this day in {{year}}, {{count}} years ago: <event>{{title}}</event>.",
    today: "today",
    // 那一天沒有收錄的大事時，近的先說
    nearest: {
      after_one: "The nearest event to {{day}} is {{count}} day later, on {{date}}:",
      after_other: "The nearest event to {{day}} is {{count}} days later, on {{date}}:",
      before_one: "The nearest event to {{day}} was {{count}} day earlier, on {{date}}:",
      before_other: "The nearest event to {{day}} was {{count}} days earlier, on {{date}}:",
    },
    other: {
      after_one: "The next one is {{count}} day later, on {{date}}:",
      after_other: "The next one is {{count}} days later, on {{date}}:",
      before_one: "The one before was {{count}} day earlier, on {{date}}:",
      before_other: "The one before was {{count}} days earlier, on {{date}}:",
    },
    next: "<event>{{title}}</event> ({{year}}).",
  },
  list: {
    title: "The whole year",
    note: "All dates are in Universal Time (UTC), and when a date differs from the one usually given, the description says so. The list covers milestones in space exploration and major discoveries, not every launch.",
    months: "Months",
    count_one: "{{count}} event",
    count_other: "{{count}} events",
    today: "Today",
    selected: "This day",
    nearest: "Nearest",
    source: "Source: ",
    wikipedia: "Wikipedia",
    related: "On this site: ",
  },
} satisfies typeof zhTW;
