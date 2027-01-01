import type zhTW from "../zh-TW/zodiac";

export default {
  meta: {
    title: "Which constellation is the Sun in today? All 13 dates, and why astrology differs",
    description:
      "See which constellation the Sun is in today or on any date. The Sun passes through 13 constellations a year, Ophiuchus included. Compare their dates with the dates in astrology.",
  },
  name: "The Sun's constellation",
  title: "The Sun is in {{name}} today",
  dayTitle: "The Sun in {{name}} on {{date}}",
  controls: {
    label: "Choose a date",
    date: "Date",
    previous: "Previous day",
    next: "Next day",
    current: "Today",
    submit: "Look up",
  },
  cityLabel: "Use the date in",
  period: "{{from}} to {{to}}",
  answer: {
    period_one:
      "For {{count}} day, from {{from}} to {{to}}, the Sun is in front of <constellation>{{name}}</constellation> as seen from Earth.",
    period_other:
      "For {{count}} days, from {{from}} to {{to}}, the Sun is in front of <constellation>{{name}}</constellation> as seen from Earth.",
    sign: "Astrology says {{sign}}. It changes sign every 30 degrees from the March equinox, but the Sun's place at the equinox has moved by about one constellation in over two thousand years.",
    sameSign: "Astrology says {{sign}} too. On this date the two happen to agree.",
    ophiuchus: "Ophiuchus runs from {{from}} to {{to}}. Astrology has no such sign.",
    inOphiuchus: "Ophiuchus is not one of the 12 signs in astrology.",
  },
  signs: {
    ari: "Aries",
    tau: "Taurus",
    gem: "Gemini",
    cnc: "Cancer",
    leo: "Leo",
    vir: "Virgo",
    lib: "Libra",
    sco: "Scorpio",
    sgr: "Sagittarius",
    cap: "Capricorn",
    aqr: "Aquarius",
    psc: "Pisces",
  },
  ring: {
    label: "Directions as seen from Earth: the Sun is in {{name}}, and astrology says {{sign}}",
    caption:
      "Earth is in the middle and the dot beside it is the Sun. Directions are real; distances are not to scale. The outer ring is the 13 astronomical constellations, which vary in size. The inner ring is the 12 signs of astrology, all the same size. The filled parts are where the Sun is on this date.",
  },
  table: {
    title: "The 13 constellations in a year",
    note: "One full circle, starting from the constellation the Sun is in on this date. Dates go by the Sun's place at noon in {{city}} and can shift by a day from year to year.",
    constellation: "Constellation",
    dates: "Sun passes through",
    sign: "Dates in astrology",
    days_one: "{{count}} day",
    days_other: "{{count}} days",
    now: "Now",
    selected: "This date",
    noSign: "Not a sign",
  },
  faq: {
    title: "Common questions",
    difference: {
      question: "Why is astrology off by almost a month?",
      answer:
        "Dates in astrology start at the March equinox and change sign every 30 degrees. Earth's axis <precession>wobbles slowly, about once every 26,000 years</precession>, so the Sun's place at the equinox moves too. Over two thousand years it has moved by about one constellation. Astrology did not follow, so while it says the Sun is in Sagittarius, the real Sun is mostly still in Libra, Scorpius, or Ophiuchus.",
    },
    ophiuchus: {
      question: "Did NASA change the zodiac and add Ophiuchus?",
      answer:
        "No. In 2016 NASA explained that <nasa>it didn't change any zodiac signs, it just did the math</nasa>. The Sun has always passed through Ophiuchus. The ancient Babylonians left it out when they divided the Sun's path into 12 parts.",
    },
    visible: {
      question: "Can I see the constellation the Sun is in?",
      answer:
        "No. It lies in the same direction as the Sun, so it is up during the day and lost in sunlight. About half a year later it is highest around midnight, which is the best time to find it. The <constellations>constellations page</constellations> lists what is up tonight.",
    },
    change: {
      question: "Are the dates the same every year?",
      answer:
        "Almost. Between nearby years they shift by a day at most, because a year is not exactly 365 days. Over longer times they drift later: one wobble of Earth's axis in about 26,000 years works out to roughly one day every 70 years.",
    },
  },
  sources: {
    title: "Sources and limits",
    method:
      "The Sun's position and constellation are calculated with <engine>Astronomy Engine</engine>, using the boundaries set by the International Astronomical Union. <earthsky>EarthSky lists the 2018 dates</earthsky>, which differ by a day or two because of the year, the time zone, and the method.",
    signs:
      "Dates in astrology come from dividing the Sun's path into 30-degree parts, starting at the March equinox. On the day the Sun crosses over, its place at noon decides, so other lists may differ by a day.",
  },
} satisfies typeof zhTW;
