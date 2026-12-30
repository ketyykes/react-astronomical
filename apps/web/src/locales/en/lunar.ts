import type zhTW from "../zh-TW/lunar";

export default {
  date: "{{day}} of {{month}}",
  leap: "leap {{month}}",
  months: Array.from({ length: 12 }, (_, index) => `month ${index + 1}`),
  days: Array.from({ length: 30 }, (_, index) => `day ${index + 1}`),
  festivals: {
    newYearEve: "Lunar New Year's Eve",
    newYear: "Lunar New Year",
    lantern: "the Lantern Festival",
    midAutumn: "the Mid-Autumn Festival",
  },
} satisfies typeof zhTW;
