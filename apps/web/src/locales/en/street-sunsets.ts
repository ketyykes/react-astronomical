import type zhTW from "../zh-TW/street-sunsets";

export default {
  meta: {
    title: "Taiwan street sunsets: dates, times and places",
    description:
      "When the setting Sun next lines up with a street in Taiwan, like Manhattanhenge: the dates, times and streets in Taipei, Taoyuan, Taichung, Nantou, Chiayi and Kaohsiung, for any year from 2025 to 2050.",
  },
  name: "Street sunsets",
  title: "Street sunsets: when the Sun lines up with a road in Taiwan",
  streets: {
    nanping: {
      name: "Nanping Road",
      place: "Taoyuan District, Taoyuan",
      section: "west of Jingguo Road",
    },
    jingguo: { name: "Jingguo Road", place: "Dajia, Taichung", section: "west of Nong'an Road" },
    qingnian: {
      name: "Qingnian 1st and 2nd Roads",
      place: "Lingya, Kaohsiung",
      section: "west of Minquan 1st Road",
    },
    "minzu-nantou": { name: "Minzu Road", place: "Nantou City", section: "west of Nanyang Road" },
    "minzu-chiayi": {
      name: "Minzu Road",
      place: "West District, Chiayi",
      section: "west of Wenhua Road",
    },
    gongyi: {
      name: "Gongyi Road",
      place: "West District, Taichung",
      section: "west of Minquan Road",
    },
    zhongxiao: {
      name: "Zhongxiao East and West Roads",
      place: "Taipei",
      section: "west of the Xinsheng Elevated Road",
    },
    emei: { name: "Emei Street", place: "Taipei", section: "west of Xining South Road" },
  },
  answer: {
    today: "This evening the setting Sun lines up with {{places}}.",
    tomorrow: "Tomorrow evening the setting Sun lines up with {{places}}.",
    later: "The next street sunset starts on {{date}} and lasts three days: {{places}}.",
    place: "{{name}} in {{place}}",
    placeAt: "{{name}} in {{place}} (around {{time}})",
    separator: ", and ",
    look: "Stand on the stretch {{section}} and look {{direction}}.",
    tips: "The times are when the Sun reaches the middle of the street; the {{minutes}} minutes before and after are also good. Clouds will hide it, so check the weather before you go.",
  },
  year: {
    title: "Street sunsets in {{year}}",
    note: "When the Sun reaches the middle of the street, in Taiwan time. The {{minutes}} minutes before and after are also good. The stretch of road is the one named by the Central Weather Administration.",
    navigation: "Other years",
    previous: "{{year}}",
    next: "{{year}}",
    street: "{{place}}, {{section}}",
  },
  view: {
    title: "The view down the street",
    lead: "The sunset moves along the horizon a little every day, so it lines up with a given street on only a few of them.",
    time: "{{date}}, {{time}}",
    states: {
      middle: "The Sun is in the middle of the street, {{altitude}}° above the horizon.",
      left: "The Sun is {{offset}}° left of the middle of the street, {{altitude}}° above the horizon.",
      right:
        "The Sun is {{offset}}° right of the middle of the street, {{altitude}}° above the horizon.",
      set: "The Sun is below the horizon.",
    },
    play: "Play",
    pause: "Pause",
    slider: "Time of the evening",
    days: { before: "10 days before", after: "10 days after" },
    street: "Street",
    option: "{{name}} ({{place}})",
    still:
      "The picture shows Zhongxiao Road in Taipei at 18:07 on May 1, 2027, with the Sun right in the middle of the street.",
    compare:
      "The views 10 days before and after are compared with the second of the three days, and start when the Sun is at the same height.",
    note: "The position and size of the Sun and the times are calculated from the location and direction of the street, as if photographed toward the sunset through a telephoto lens from a footbridge, assuming no hills or tall buildings at the end of the street. The buildings, traffic, street lights and clouds are illustrative and do not show the real street. The sky color follows a <atmosphere>method for light scattering in the atmosphere</atmosphere>, with brightness and glare adjusted. You can look at the Sun in this picture, but never at the real one.",
  },
  faq: {
    title: "Common questions",
    what: {
      question: "What is a street sunset?",
      answer:
        "When the Sun sets in exactly the direction a street runs, it hangs between the two rows of buildings. In Taiwan this is called xuánrì (懸日), the “hanging Sun”. The best-known example is <nyc>Manhattanhenge</nyc> in New York, in late May and mid-July. Like the Central Weather Administration, this page lists the best three days each time. For a few days before and after, the Sun also crosses the middle of the street, but too high or too low.",
    },
    twice: {
      question: "Why twice a year, and on almost the same dates?",
      answer:
        "Until the June solstice the sunset moves a little further north each day, and afterwards it moves back south, so it passes the same street twice. The closer a street runs to due west, the closer the two dates are to the equinoxes, as on Gongyi Road in Taichung. The direction of sunset on a given date hardly changes from year to year, so the dates shift by only about a day.",
    },
    other: {
      question: "Does it happen on other streets?",
      answer:
        "Yes. By our calculation, any street in Taiwan whose western end points between about 245° and 295° has it twice a year, if nothing blocks the far end. The <sun>sunrise and sunset page</sun> gives the direction of sunset on any date. During a street sunset the Sun is still above the horizon, so its direction is 1 to 3 degrees less than at sunset.",
    },
    safety: {
      question: "What should I be careful about?",
      answer:
        "Stay out of the traffic lanes and do not look straight at the Sun. Taiwan's <cwa>Central Weather Administration warns</cwa> that the Sun can still be strong at that time and asks people to watch the traffic. It suggests dark sunglasses for longer viewing, but <nasa>NASA says</nasa> regular sunglasses, however dark, are not safe for looking at the Sun, so do not stare even with them on.",
    },
  },
  sources: {
    title: "Sources and limits",
    method:
      "The dates and times here are calculated from the position of the Sun; they are not an official forecast. The direction of each street is worked out from the Central Weather Administration forecasts for <y2025>2025</y2025>, <y2026>2026</y2026> and <y2027>2027</y2027> (in Chinese). The administration does not say how it picks the three days, so that part is inferred from the dates it has published.",
    accuracy:
      "All 48 events from 2025 to 2027 have the same dates as the official forecasts, with times within a minute. Checked against <y2021>2021</y2021> and <y2024>2024</y2024>, 24 of 32 events have the same dates and the rest differ by one day, so dates in other years may be off by a day as well. The administration <annual>publishes the next year's forecast every October</annual>. If they disagree, trust the official forecast.",
    limits:
      "The time shifts slightly with where you stand. Clouds, distant hills and new buildings can block the Sun and are not included.",
  },
} satisfies typeof zhTW;
