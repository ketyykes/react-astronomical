import type zhTW from "../zh-TW/birthday";
import sky from "./sky";

const { sirius, procyon, altair, vega, pollux, arcturus, capella, aldebaran, regulus } = sky.stars;

export default {
  meta: {
    title: "The sky the night you were born | Birthday star chart",
    description:
      "Enter your birthday and birthplace to see the stars, Moon and planets that night, the dates of your Chinese lunar birthday, your age on seven other planets, and the star whose light set out soon after you were born.",
    resultTitle: "{{date}}: the sky over {{city}}",
    resultDescription:
      "The star chart, Moon phase and visible planets over {{city}} on the night of {{date}}, plus the Chinese lunar birthday, ages on other planets and a birthday star.",
  },
  name: "Birthday sky",
  title: "The sky the night you were born",
  resultTitle: "{{date}}: the sky over {{city}}",
  intro:
    "Pick your birthday and the city you were born in to see what was up there that night, when your Chinese lunar birthday falls, and how old you are on other planets.",
  preview: {
    chart: {
      title: "That night's star chart",
      text: "The stars, Moon and planets overhead at 9 in the evening.",
    },
    lunar: {
      title: "Your lunar birthday",
      text: "Its dates over the next few years, and when it falls on your calendar birthday.",
    },
    ages: {
      title: "Your age on other planets",
      text: "You may be well past 100 on Mercury, and not even 1 on Neptune.",
    },
    star: {
      title: "Your birthday star",
      text: "One star is just the right distance away: the light we see from it today left soon after you were born.",
    },
  },
  form: {
    another: "Try another birthday",
    date: "Birthday",
    city: "City of birth",
    submit: "See that night's sky",
    errors: {
      malformed: "Enter a full date from {{first}} to {{last}}.",
      nonexistent: "That date doesn't exist. Enter one from {{first}} to {{last}}.",
      tooEarly: "The earliest date is {{first}} and the latest is {{last}}.",
      future: "That day hasn't come yet. Enter a date from {{first}} to {{last}}.",
    },
  },
  historyLink: "See what happened in space on {{date}}",
  summary: {
    moment: "This is the sky at {{time}} on {{weekday}}, {{date}}.",
    lateDarkness: "It was still light at 9 pm, so the chart shows the moment it got dark.",
    twilight: "The sky never got fully dark that night and kept a faint glow.",
    moon: "The Moon is in its {{phase}} phase, {{percent}}% lit.",
    planets: "Visible that night: {{planets}}.",
    noPlanets: "No planets were easy to see that night.",
    sun: "On that day the Sun was in front of <constellation>{{name}}</constellation>. That is the astronomical constellation, and <zodiac>its dates differ from the signs in astrology</zodiac>.",
  },
  night: {
    title: "Stand under that night's sky",
    answer:
      "In {{city}} the Sun set at {{sunset}} and rose again at {{sunrise}}. Once it got dark, this is what was overhead.",
    circledStar: "The circled star is your birthday star, {{star}}.",
    laterStar: "Your birthday star, {{star}}, was highest at {{time}}.",
    label: "The sky the night you were born; drag or use the arrow keys to look around",
    still: "This is the view to the {{direction}} at {{time}}.",
    facing: "Looking {{direction}}",
    play: "Play",
    pause: "Pause",
    slider: "Time that night",
    yourStar: "Your star, {{star}}",
    when: "When each was highest while it was dark",
    highest: "Highest at {{time}}, toward the {{direction}}, {{altitude}}° up.",
    noStar:
      "Your birthday star, {{star}}, was less than 10° up while it was dark that night, so it was hard to see.",
    note: "The stars, Moon and planets are in their calculated positions, and the Moon is drawn {{scale}} times larger. The Milky Way is brighter than it looks to the eye. The sky colors, hills and house are only for illustration, and clouds and city lights are left out.",
  },
  lunar: {
    title: "Your lunar birthday",
    note: "Dates in the Chinese lunar calendar follow the Moon, so they fall on a different calendar day each year.",
    link: "In the Chinese lunar calendar it was {{lunar}}: see the dates for the next few years",
    date: "Chinese lunar calendar: {{lunar}}",
    day: "{{weekday}}, {{date}}",
    today: "Today is your lunar birthday{{note}}.",
    next: "Your next lunar birthday is <day>{{date}}</day>{{note}}.",
    later: "After that",
    shortMonth: " (no day 30 that month, so day 29)",
    sameDay: {
      title: "When do both birthdays fall on the same day?",
      today_one:
        "Today is that day. You turn {{count}}, and the Moon's phase is close to what it was the night you were born.",
      today_other:
        "Today is that day. You turn {{count}}, and the Moon's phase is close to what it was the night you were born.",
      next_one:
        "The next time is {{date}}{{note}}, when you turn {{count}}. The Moon's phase will be close to what it was the night you were born.",
      next_other:
        "The next time is {{date}}{{note}}, when you turn {{count}}. The Moon's phase will be close to what it was the night you were born.",
      untilHundred: "From birth to your 100th birthday in {{year}}",
      untilData: "From birth to {{year}}, where our lunar calendar data ends",
      all_one: "{{until}}, it happens once: {{list}}.",
      all_other: "{{until}}, it happens {{count}} times: {{list}}.",
      item_one: "age {{count}} ({{year}})",
      item_other: "age {{count}} ({{year}})",
      shortItem_one: "age {{count}} ({{year}}, on day 29)",
      shortItem_other: "age {{count}} ({{year}}, on day 29)",
      none: "{{until}}, there is no year when they fall on the same day.",
    },
    moonLink: "See what the Moon looked like that night, and when it rose and set",
    leap: "You were born in {{leapMonth}}, which does not come every year. These dates use {{leapMonth}} in years that have it and {{month}} in years that don't. That is a common choice, not a fixed rule.",
    thirtieth:
      "Lunar months have 29 or 30 days. In years when that month has no day 30, day 29 is used.",
    midnight:
      "The lunar date is for the calendar day you entered. The custom of counting births after 11 pm as the next day is not applied.",
  },
  chart: {
    label: "Star chart for {{city}}, {{date}}, {{time}}",
    caption: "The sky at {{time}} on {{date}}.",
  },
  share: {
    copy: "Copy link",
    copied: "Copied",
    failed: "Couldn't copy. Copy it from the address bar",
    note: "The link includes this birthday, so anyone who has it can see the date.",
  },
  ages: {
    title: "Your age on other planets",
    note_one:
      "You are {{count}} on Earth. One trip around the Sun makes a year, so the faster a planet goes around, the older you are there. The thick lines are drawn in proportion to age.",
    note_other:
      "You are {{count}} on Earth. One trip around the Sun makes a year, so the faster a planet goes around, the older you are there. The thick lines are drawn in proportion to age.",
    value: "{{years}} <unit>years</unit>",
    lessThan: "<{{years}}",
    nextBirthday: "Next birthday",
  },
  star: {
    title: "Your birthday star",
    note: "Light covers one light-year in a year. Among the stars you can see from {{city}}, your birthday star is the one whose distance in light-years comes closest to your age without going over.",
    noteTraveling:
      "Light covers one light-year in a year. You get a birthday star once your age passes the distance, in light-years, of a star you can see from {{city}}. Until then, here is the nearest of them.",
    arrived_one:
      "{{star}} is about {{distance}} light-years away. The light reaching Earth now set out around {{year}}, when you were about {{count}} year old.",
    arrived_other:
      "{{star}} is about {{distance}} light-years away. The light reaching Earth now set out around {{year}}, when you were about {{count}} years old.",
    arrivedAtBirth:
      "{{star}} is about {{distance}} light-years away. The light reaching Earth now set out around {{year}}, soon after you were born.",
    traveling:
      "{{star}} is the nearest star that is easy to see from {{city}}, about {{distance}} light-years away. The light that left it when you were born is still on its way, with about {{years}} years to go.",
    accuracy:
      "Distances are measured and carry some error, so the year and the age are approximate. Whether you can see {{star}} tonight depends on the season and the weather.",
    path: {
      birth: "Born {{year}}",
      today: "Today",
      departure: "{{year}}: light sets out",
      earth: "Earth",
      progress: "Light from your birth is here",
    },
  },
  stars: {
    sirius,
    procyon,
    altair,
    vega,
    pollux,
    arcturus,
    capella,
    aldebaran,
    regulus,
    "alpha-centauri": "Alpha Centauri",
    "epsilon-eridani": "Epsilon Eridani",
    "tau-ceti": "Tau Ceti",
    "eta-cassiopeiae": "Eta Cassiopeiae",
    "delta-pavonis": "Delta Pavonis",
    "beta-hydri": "Beta Hydri",
    "pi3-orionis": "Pi3 Orionis",
    "mu-herculis": "Mu Herculis",
    "delta-eridani": "Delta Eridani",
    denebola: "Denebola",
    porrima: "Porrima",
    "beta-trianguli-australis": "Beta Trianguli Australis",
    alshain: "Alshain",
    rasalhague: "Rasalhague",
    castor: "Castor",
    caph: "Caph",
    zosma: "Zosma",
    "epsilon-scorpii": "Epsilon Scorpii",
    "epsilon-cygni": "Epsilon Cygni",
    alphecca: "Alphecca",
    "kaus-borealis": "Kaus Borealis",
    alioth: "Alioth",
    ankaa: "Ankaa",
    cursa: "Cursa",
    "theta-pegasi": "Theta Pegasi",
    alpheratz: "Alpheratz",
    ruchbah: "Ruchbah",
    alnair: "Alnair",
    alkaid: "Alkaid",
    algedi: "Algedi",
    alhena: "Alhena",
    "cor-caroli": "Cor Caroli",
    "tau-sagittarii": "Tau Sagittarii",
    dubhe: "Dubhe",
  },
  faq: {
    title: "FAQ",
    sameDay: {
      question: "Do calendar and lunar birthdays really match every 19 years?",
      answer:
        "Not always. Nineteen years and 235 cycles of the Moon <metonic>differ by only about 2 hours</metonic>, and the Chinese lunar calendar has <leap>about seven leap months in 19 years</leap>, so dates and Moon phases nearly repeat every 19 years. But calendars count whole days, so the match is often off by one. By our lunar calendar data, about 57% of people born from 1940 to 2000 get an exact match on their 19th birthday.",
    },
    ages: {
      question: "How is my age on another planet worked out?",
      answer:
        "Take the number of days since you were born and divide it by the number of days that planet needs to go around the Sun. Planets closer to the Sun are faster: Mercury takes <mercury>about 88 days</mercury>, while Neptune takes <neptune>about 60,189 days</neptune>, or roughly 165 years. Nobody has ever lived to be 1 on Neptune.",
    },
    sunSign: {
      question: "Why isn't the Sun in my zodiac sign?",
      answer:
        "Because the two divide the sky differently. Astrology splits the Sun's yearly path into 12 equal parts. Astronomical constellations vary in size, and the Sun passes through 13 of them; <ophiuchus>the extra one is Ophiuchus</ophiuchus>. Earth's axis also <precession>wobbles slowly, once every 26,000 years or so</precession>, and over two thousand years that has shifted the Sun's place on any given date by about one constellation.",
    },
    starlight: {
      question: "Why does starlight come from the past?",
      answer:
        "Because light needs time to reach us. Vega is about 25 light-years away, so we see it as it was about 25 years ago. <past>The same goes for the Sun</past>, which we see as it was about 8 minutes ago.",
    },
  },
  sources: {
    title: "Sources and limits",
    sky: "The chart, Moon and planets are calculated with <engine>Astronomy Engine</engine>. Weather, light pollution and terrain are not included, so the real view that night may have been different.",
    lunar:
      "Lunar dates follow the <hko>Hong Kong Observatory's calendar conversion tables</hko> and run to the end of 2100. The same lunar calendar applies in every city.",
    periods:
      "Orbital periods are the sidereal periods in <nasa>NASA's planetary fact sheets</nasa>.",
    stars:
      "Star distances come from the <hyg>HYG 4.1 catalog</hyg> (<license>CC BY-SA 4.0</license>). We picked named stars visible to the naked eye and converted their distances to light-years.",
  },
} satisfies typeof zhTW;
