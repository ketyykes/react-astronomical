import type zhTW from "../zh-TW/moon";

export default {
  meta: {
    title: "Moon phases | When the Moon is up tonight, moonrise and calendar",
    monthTitle: "Moon tonight: when it is up, phases, moonrise and moonset in {{month}}",
    description:
      "When you can see the Moon tonight, how much of it is lit, and the date of the next full and new moon. Look up the phase, moonrise and moonset for any day from 1900 to 2100, in the local time of your city.",
  },
  name: "Moon phases",
  sky: "See the sky on this night",
  landings: "See where every Moon landing came down",
  title: {
    tonight: "Tonight's Moon <wbr/>over {{city}}",
    other: "The Moon over {{city}} <wbr/>on {{date}}",
  },
  controls: {
    label: "Choose a date",
    date: "Date",
    previous: "Previous day",
    next: "Next day",
    current: "Tonight",
    submit: "Show",
  },
  answer: {
    near: "close to {{phase}}",
    visibility: {
      all: "{{phase}}, up all night.",
      afterRise: "{{phase}}, visible after it rises at {{time}}.",
      beforeSet: "{{phase}}, visible from dusk until it sets at {{time}}.",
      dawn: "{{phase}}, low in the east before sunrise, rising at {{time}}.",
      dusk: "{{phase}}, low in the west after sunset, setting at {{time}}.",
      none: "{{phase}}, not visible all night.",
    },
    nextDay: "{{time}} the next day",
    onDate: "{{time}} on {{date}}",
    now: {
      up: "Right now ({{time}}) the Moon is above the horizon and {{percent}}% lit.",
      down: "Right now ({{time}}) the Moon is below the horizon and {{percent}}% lit.",
    },
    lunar: "In the Chinese lunar calendar it is {{lunar}}.",
    festival: "It is {{festival}}, {{lunar}} in the Chinese lunar calendar.",
    largest:
      "It is the largest full moon of {{year}} and a supermoon, slightly bigger and brighter than usual.",
    super: "It is a supermoon, slightly bigger and brighter than usual.",
    next: "The next {{phase}} is on {{date}} at {{time}}, {{countdown}}.",
    today: "later today",
    tomorrow: "tomorrow",
    days: "{{days}} days from now",
    following: "The {{phase}} is on {{date}} at {{time}}, {{countdown}}.",
    sameDay: "on this day",
    dayAfter: "the next day",
    daysLater: "{{days}} days later",
  },
  neighbors: {
    closest: "Nearest to the Moon is {{name}}: closest at {{time}}, {{separation}}° {{side}}.",
    hidden: "The Moon hides {{name}} for a while; at {{time}} it is behind the Moon.",
    others: "Also nearby: {{list}}.",
    item: "{{name}} ({{separation}}° {{side}} at {{time}})",
    itemHidden: "{{name}} (hidden by the Moon at {{time}})",
    scale: "A fist at arm's length covers about 10°.",
    none: "No naked-eye planet or first-magnitude star is within 10° of the Moon on this night, not counting any too close to the horizon.",
    chart: "See the sky at that moment",
  },
  disc: {
    label: "The Moon as seen from {{city}}: {{phase}}, {{percent}}% lit",
    southern:
      "Shown as it looks from the Southern Hemisphere, upside down compared with the northern view.",
  },
  month: {
    title: "The Moon over the coming month",
    slider: "Choose a night",
    play: "Play a month",
    pause: "Pause",
    night: "{{date}}, 9 p.m., {{percent}}% lit",
    open: "See the Moon on this date",
    hint: "The line between light and dark, the slight wobble and the change in size with distance are calculated for each moment. The Moon tilts as it rises and sets, but not in this picture. The faint light on the dark side is brightened, and the glow is for illustration.",
  },
  facts: {
    illumination: "Illuminated",
    rise: "Moonrise",
    transit: "Highest",
    altitude: "{{altitude}}° up",
    set: "Moonset",
    distance: "Distance from Earth",
    kilometers: "{{distance}} km",
  },
  calendar: {
    title: "Moon phases in {{month}}",
    note: "Each Moon is drawn as it looks at 9 pm in {{city}}. New moon, first quarter, full moon and last quarter also show their local time. Select a day to see its Moon.",
    navigation: "Change month",
    previous: "Previous",
    current: "This month",
    next: "Next",
    jump: "Jump to",
    submit: "Go",
    day: "{{phase}}, {{percent}}% lit",
    quarterDay: "{{percent}}% lit",
  },
  times: {
    title: "Moonrise and moonset in {{month}}",
    note: "Listed by local date in {{city}}, with how much of the Moon is lit at 9 pm. The Moon rises about 50 minutes later each day on average, so about one day a month has no moonrise and one has no moonset.",
    date: "Date",
    rise: "Rises",
    set: "Sets",
    illumination: "Lit",
    none: "None",
  },
  quarters: {
    title: "Upcoming new and full moons",
    note: "Includes first and last quarters, in {{city}} local time.",
    phase: "Phase",
    date: "Date",
    time: "Time",
    years: "Every full moon and supermoon of the year",
    year: "{{year}}",
  },
  // The map: what the dark patches are called and which ones are lit that night
  surface: {
    title: "What are the dark patches on the Moon?",
    label: "Image of the near side of the Moon with the names of ten seas and four craters",
    orientation:
      "This is the side of the Moon that always faces Earth. The pattern tilts to one side as the Moon rises and sets.",
    dimmed: "The dimmed part gets no sunlight on this night.",
    what: "The dark patches are called seas, or maria, but there is no water in them. They are plains of dark rock, left when lava flowed into low basins long ago and hardened.",
    lit: {
      all: "On this night the Sun lights every sea on the map.",
      some: "On this night the Sun lights {{seas}}; the others are mostly in the dark.",
      most: "On this night the Sun lights every sea on the map except {{seas}}.",
      none: "On this night only the edge of the Moon is lit, and all the seas on the map are in the dark.",
    },
    relief: {
      flat: "Sunlight comes from straight ahead, so craters cast almost no shadows. Pick another night to look for craters. What stands out now is the bright streaks that spread out from Tycho and Copernicus.",
      terminator:
        "With binoculars, look along the line between light and dark, where craters cast the longest shadows and stand out most.",
      craters:
        "Near the line between light and dark is a good place for binoculars, because long shadows make craters stand out. Look for {{craters}}.",
    },
    rabbit:
      "To find the Moon rabbit, start with the Sea of Serenity and the Sea of Tranquility, which form its head. The Sea of Fertility and the Sea of Nectar are its floppy ears, the Sea of Rains is its chest, and the dark areas south of that are its hind legs. People see different things: some see a face.",
    craterNote:
      "The small circles are craters. With sharp eyes you may see {{craters}} without any equipment, along with the bright streaks around Tycho and Copernicus.",
    landing:
      "The first people to land on the Moon, in 1969, touched down in the Sea of Tranquility. A map shows <landings>where the other missions landed</landings>.",
    source:
      "The image is made from photos by <svs>NASA’s Lunar Reconnaissance Orbiter</svs>, and positions come from the <names>International Astronomical Union’s list of place names</names>. The descriptions of the patches and craters are based on <nasa>NASA’s Moon viewing guide</nasa>, and the rabbit and the streaks at full Moon on <rabbit>Astronomy Now</rabbit>. The Moon wobbles slightly, so features can appear a few degrees from where they are on the map.",
    // lines is the name on the map; | marks a line break
    seas: {
      frigoris: { name: "the Sea of Cold", lines: "Sea of Cold" },
      imbrium: { name: "the Sea of Rains", lines: "Sea of|Rains" },
      serenitatis: { name: "the Sea of Serenity", lines: "Sea of|Serenity" },
      procellarum: { name: "the Ocean of Storms", lines: "Ocean of|Storms" },
      crisium: { name: "the Sea of Crises", lines: "Sea of|Crises" },
      tranquillitatis: { name: "the Sea of Tranquility", lines: "Sea of|Tranquility" },
      fecunditatis: { name: "the Sea of Fertility", lines: "Sea of|Fertility" },
      nectaris: { name: "the Sea of Nectar", lines: "Sea of|Nectar" },
      nubium: { name: "the Sea of Clouds", lines: "Sea of|Clouds" },
      humorum: { name: "the Sea of Moisture", lines: "Sea of|Moisture" },
    },
    craters: {
      aristarchus: "Aristarchus",
      copernicus: "Copernicus",
      kepler: "Kepler",
      tycho: "Tycho",
    },
  },
  faq: {
    title: "Common questions",
    delay: {
      question: "Why does the Moon rise later every day?",
      answer:
        "The Moon rises about 50 minutes later each day because it moves east along its orbit, so after one full rotation Earth has to keep turning for a while to catch up. That is why the Moon is somewhere else at the same time each night. A new moon rises and sets with the Sun, so you can't see it all night; a full moon rises around sunset and sets around sunrise; a few days later you have to wait until midnight. The delay ranges from about 30 to 70 minutes a day in the subtropics, and it varies more the farther you are from the equator.",
    },
    daytime: {
      question: "Why can I see the Moon during the day?",
      answer:
        "Seeing the Moon in daylight is normal: on average it is up for half of the daytime, and it is bright enough to stand out against a blue sky. It is easiest to spot in the afternoon around first quarter and in the morning around last quarter. A full moon only rises around sunset and a new moon is too close to the Sun, so you won't see either of those by day.",
    },
    neighbor: {
      question: "What is the bright star next to the Moon?",
      answer:
        "Usually a planet. The Moon and the planets follow almost the same path across the sky, so the Moon passes every planet once a month. The brightest is most often Venus or Jupiter, followed by Mars and Saturn. It can also be one of a few bright stars: Aldebaran, Pollux, Regulus, Spica or Antares. The top of this page lists the ones near the Moon on the night you choose, and on which side of it. They only look close: the Moon is about 384,000 km away, and Venus is about 100 times farther even at its nearest.",
    },
    phases: {
      question: "Why does the Moon have phases?",
      answer:
        "The Moon has phases because it orbits Earth, so the amount of its sunlit side that we can see keeps changing. The Moon gives off no light of its own, but half of it is always lit by the Sun. When the Moon is in the same direction as the Sun, the lit half faces away from us and we have a new moon; when it is in the opposite direction, the whole lit half faces us and we have a full moon. Going from one new moon to the next takes about 29.5 days on average. Earth's shadow has nothing to do with the phases; when the Moon enters that shadow, it is a lunar eclipse.",
    },
    quarters: {
      question: "How do you tell a first quarter moon from a last quarter moon?",
      answer:
        "The easiest way to tell a first quarter moon from a last quarter moon is by the time: a first quarter moon is high in the sky around sunset and sets around midnight, while a last quarter moon rises around midnight and is high around sunrise. The shape depends on your hemisphere. Facing south in the Northern Hemisphere, the right half is lit at first quarter and the left half at last quarter; facing north in the Southern Hemisphere, it is the other way around.",
    },
    illusion: {
      question: "Why does the Moon look so big when it rises?",
      answer:
        "The rising Moon looks huge because of an illusion; it is not actually any bigger. Take one photo when it is low and another when it is high, with the same zoom, and the Moon is just as wide in both. People have noticed this for thousands of years, and there is <illusion>still no agreed explanation</illusion>.",
    },
    color: {
      question: "Why does the Moon sometimes look yellow or orange?",
      answer:
        "Because it is low in the sky. Near the horizon, moonlight passes through much more air, <sky>which scatters the blue light away and leaves the yellow and red</sky>, just as with a setting Sun. It turns white again as it climbs. Dust or haze makes the color deeper.",
    },
    eclipses: {
      question: "Why isn't there a lunar eclipse at every full moon?",
      answer:
        "There isn't a lunar eclipse at every full moon because the Moon's orbit is tilted by about 5° relative to Earth's, so the Moon passes above or below Earth's shadow at most full moons. It only enters the shadow when a full moon happens near the points where the two orbital planes cross, which is about every six months. To find the next one you can see, check the <eclipses>solar and lunar eclipse dates</eclipses>.",
    },
  },
  sources: {
    title: "Sources and limits",
    engine:
      "The times of new, full and quarter moons come from <engine>Astronomy Engine</engine>. Daily phases, moonrise and moonset use the formulas in Jean Meeus's Astronomical Algorithms. For 2027 the phase times are identical to the <almanac>almanac of the Taipei Astronomical Museum</almanac>, and moonrise and moonset in Taipei match it to within 1 minute.",
    lunar:
      "Lunar dates follow the <hko>Hong Kong Observatory's calendar conversion tables</hko>, checked for every day from 1901 to 2100. The same lunar calendar applies in every city.",
    surface:
      "The live Moon is drawn with <kit>maps from NASA's Scientific Visualization Studio</kit>. The image comes from the Lunar Reconnaissance Orbiter's wide-angle camera, and the shading and shadows of the craters are calculated from the same spacecraft's laser altimeter data.",
    limits:
      "Moonrise and moonset are when the top edge of the Moon touches a flat horizon. Behind hills or buildings it appears later and disappears earlier. Weather is not included, so check the <stargazing>stargazing forecast</stargazing> for clouds.",
  },
} satisfies typeof zhTW;
