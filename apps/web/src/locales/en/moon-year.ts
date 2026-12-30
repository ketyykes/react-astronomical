import type zhTW from "../zh-TW/moon-year";

export default {
  meta: {
    title: "Full moons in {{year}}: dates, times, supermoons and lunar eclipses",
    description:
      "The date and time of every full and new moon in {{year}}, with the supermoons, the largest and smallest full moons, the Mid-Autumn Festival and the lunar eclipses marked. Shown in the local time of the city you choose.",
  },
  title: "Full moons in {{year}}",
  navigation: {
    switch: "Change year",
    label: "Other years",
    previous: "Previous year",
    next: "Next year",
  },
  summary: {
    total: "{{year}} has {{number}} full moons, and the largest is on {{date}}.",
    midAutumn: {
      same: "The Mid-Autumn Festival is on {{festival}}, and the Moon is full that day at {{time}}.",
      next: "The Mid-Autumn Festival is on {{festival}}, and the Moon is full the next day at {{time}}.",
      other:
        "The Mid-Autumn Festival is on {{festival}}, and the Moon is full on {{date}} at {{time}}.",
    },
    super: "{{number}} of them are supermoons: {{dates}}.",
  },
  compare: {
    note: "Both Moons are drawn to the scale you would see. The largest is {{percent}}% wider than the smallest, but the two are months apart, so it is very hard to tell them apart by eye.",
    largest: "Largest full moon",
    smallest: "Smallest full moon",
    distance: "{{distance}} km",
  },
  eclipse: {
    visible: "{{kind}}, visible from {{city}}",
    faint: "{{kind}}, hard to notice by eye",
    hidden: "{{kind}}, not visible from {{city}}",
  },
  lunar: "{{lunar}} in the lunar calendar",
  full: {
    title: "Every full moon",
    note: "In {{city}} local time, with distances measured from the centre of Earth. Select a date to see moonrise and moonset that day.",
    date: "Date",
    time: "Time",
    distance: "Distance (km)",
    tags: {
      largest: "Largest of the year",
      smallest: "Smallest of the year",
      super: "Supermoon",
      blue: "Blue moon",
      midAutumn: "Closest to the Mid-Autumn Festival ({{date}})",
    },
  },
  new: {
    title: "Every new moon",
    note: "Nights around new moon have no moonlight, which makes them best for stars and the Milky Way. In Taiwan, the day of the new moon is the first day of a lunar month.",
  },
  faq: {
    title: "Common questions",
    midAutumn: {
      question: "Is the Moon always full at the Mid-Autumn Festival?",
      answer:
        "Not always; most often it is full the day after. The festival is day 15 of the eighth lunar month. Across the 201 festivals from 1900 to 2100, the Moon is full on day 15 in 76 years, on day 16 in 97 years and on day 17 in 28 years, in Taiwan time. A lunar month starts on the day of the new moon, and going from new to full takes anywhere from 13.9 to 15.6 days. Even so, at 9 pm on the festival at least 96% of the Moon is lit, so it always looks round.",
    },
    super: {
      question: "What is a supermoon?",
      answer:
        "A supermoon is a full moon that is unusually close to Earth, so it looks slightly larger and brighter. It is <nasa>not an official astronomical term</nasa> and there is no single definition. This page uses the same rule as <list>Fred Espenak's list</list>: the Moon's distance changes during each orbit, and a full moon counts if it falls within the closest tenth of that range. Compared with the smallest full moon of the year it is up to 14% wider and 30% brighter, but without two Moons side by side it is hard to notice.",
    },
    blue: {
      question: "Why do some years have 13 full moons, and what is a blue moon?",
      answer:
        "Twelve full moons take only about 354 days, 11 days short of a year, so every two or three years there is one extra. In those years some month has two full moons, and the second is called a blue moon, which <blue>has nothing to do with its colour</blue>. Another definition is the third of four full moons in one season; this page marks the second full moon in a month.",
    },
  },
  sources: {
    title: "Sources",
    engine:
      "Times and distances come from <engine>Astronomy Engine</engine>, rounded to the minute. For 2027 the times are identical to the <almanac>almanac of the Taipei Astronomical Museum</almanac>, and the largest and smallest distances agree to within about 10 km.",
    lunar: "Lunar dates follow the <hko>Hong Kong Observatory's calendar conversion tables</hko>.",
    links:
      "To see when the Moon is up on a given night, check <moon>Moon phases</moon>. To see where each eclipse is visible and when it starts, check <eclipses>solar and lunar eclipses</eclipses>.",
    calendar:
      "Meteor showers and planets are listed in the <calendar>{{year}} sky calendar</calendar>.",
  },
} satisfies typeof zhTW;
