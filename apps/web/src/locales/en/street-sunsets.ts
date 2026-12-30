import type zhTW from "../zh-TW/street-sunsets";

export default {
  meta: {
    title: "Taiwan street sunsets: dates, times and places",
    description:
      "When the setting Sun next lines up with a street in Taiwan, like Manhattanhenge: the dates, times and streets in Taipei, Taoyuan, Taichung, Nantou, Chiayi and Kaohsiung, for any year.",
  },
  name: "Street sunsets",
  title: "When the Sun sets down the street in Taiwan",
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
    today: "This evening the Sun sets down {{places}}.",
    tomorrow: "Tomorrow evening the Sun sets down {{places}}.",
    later: "The next street sunset starts on {{date}} and lasts three days: {{places}}.",
    place: "{{name}} in {{place}}",
    separator: ", and ",
    look: "Stand on the stretch {{section}} and look {{direction}}. The best view is within {{minutes}} minutes of the time when the Sun reaches the middle of the street.",
    weather: "Clouds will hide it, so check the weather before you go.",
  },
  year: {
    title: "Street sunsets in {{year}}",
    note: "When the Sun reaches the middle of the street, in Taiwan time. The {{minutes}} minutes before and after are also good. The stretch of road is the one named by the Central Weather Administration.",
    navigation: "Other years",
    previous: "{{year}}",
    next: "{{year}}",
    street: "{{place}}, {{section}}",
  },
  figure: "The sunset moves a little each day, so it lines up with a street for only a few days.",
  faq: {
    title: "Common questions",
    what: {
      question: "What is a street sunset?",
      answer:
        "When the Sun sets in exactly the direction a street runs, it hangs between the two rows of buildings. In Taiwan this is called xuánrì (懸日), the “hanging Sun”. The best-known example is <nyc>Manhattanhenge</nyc> in New York, in late May and mid-July.",
    },
    twice: {
      question: "Why twice a year, and on almost the same dates?",
      answer:
        "Until the June solstice the sunset moves a little further north each day, and afterwards it moves back south, so it passes the same street twice. The closer a street runs to due west, the closer the two dates are to the equinoxes, as on Gongyi Road in Taichung. The direction of sunset on a given date hardly changes from year to year, so the dates shift by only about a day.",
    },
    other: {
      question: "Does it happen on other streets?",
      answer:
        "Yes. In Taiwan, any street whose western end points between about 245° and 295° has it twice a year, if nothing blocks the far end. The <sun>sunrise and sunset page</sun> gives the direction of sunset on any date. During a street sunset the Sun is still above the horizon, so its direction is 1 to 3 degrees less than at sunset.",
    },
    safety: {
      question: "What should I be careful about?",
      answer:
        "Stay out of the traffic lanes and do not stare at the Sun. Taiwan's <cwa>Central Weather Administration warns</cwa> that the Sun can still be strong at that time, and asks people to watch the traffic. <nasa>NASA says</nasa> regular sunglasses, however dark, are not safe for looking at the Sun.",
    },
  },
  sources: {
    title: "Sources and limits",
    method:
      "The dates and times here are calculated from the position of the Sun; they are not an official forecast. The direction of each street, and the lowest height at which the Sun is still in view, are worked out from the Central Weather Administration forecasts for <y2025>2025</y2025>, <y2026>2026</y2026> and <y2027>2027</y2027> (in Chinese).",
    accuracy:
      "The calculated dates are the same as all 48 events in those three years, and the times are within a minute. In other years a date may differ by one day. The administration <annual>publishes the next year's forecast every October</annual>. If they disagree, trust the official forecast.",
    limits:
      "The time shifts slightly with where you stand. Clouds, distant hills and new buildings can block the Sun and are not included.",
  },
} satisfies typeof zhTW;
