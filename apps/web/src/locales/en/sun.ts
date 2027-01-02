import type zhTW from "../zh-TW/sun";

export default {
  meta: {
    title: "Sunrise and sunset times: when does it get dark today?",
    description:
      "Sunrise and sunset times for any day from 1900 to 2100, with day length, golden hour, blue hour, twilight and the direction of the rising and setting Sun. Covers 14 cities including Taipei, Hong Kong, Tokyo, Singapore, Sydney, London and New York.",
  },
  name: "Sunrise and Sunset",
  title: {
    today: "Sunrise and sunset in {{city}} today",
    other: "Sunrise and sunset in {{city}} on {{date}}",
  },
  controls: {
    label: "Choose a date",
    date: "Go to a date (1900 to 2100)",
    previous: "Previous day",
    next: "Next day",
    today: "Today",
    submit: "Go",
  },
  answer: {
    sunrise: "Sunrise",
    sunset: "Sunset",
    direction: "{{direction}}, {{azimuth}}°",
    now: {
      beforeSunrise: "Sunrise is in {{duration}}",
      daytime: "Sunset is in {{duration}}",
      afterSunset: "The Sun has set. It rises at {{time}} tomorrow",
    },
    daylight: {
      longer: "There are {{length}} of daylight, {{difference}} more than the day before.",
      shorter: "There are {{length}} of daylight, {{difference}} less than the day before.",
      same: "There are {{length}} of daylight, the same as the day before.",
    },
    evening:
      "In the evening, golden hour is from {{golden}} to {{blue}}, followed by blue hour until {{civil}}. It gets dark at {{dusk}} and is fully dark at {{dark}}.",
    eveningWithoutDarkness:
      "In the evening, golden hour is from {{golden}} to {{blue}}, followed by blue hour until {{civil}}. It gets dark at {{dusk}}, but never fully dark that night.",
  },
  spots: "Where to watch sunrise and sunset in Taiwan",
  streets: "When the setting Sun next lines up with a street",
  duration: {
    both: "{{hours}} h {{minutes}} min",
    hours: "{{hours}} h",
    minutes: "{{minutes}} min",
  },
  difference: {
    both: "{{minutes}} min {{seconds}} s",
    minutes: "{{minutes}} min",
    seconds: "{{seconds}} s",
  },
  nextDay: "{{time}} the next day",
  path: {
    label:
      "Path of the Sun across the sky in {{city}} on {{date}}. It rises in the {{sunriseDirection}} at {{sunrise}}, is highest at {{noon}} in the {{noonDirection}}, {{altitude}}° up, and sets in the {{sunsetDirection}} at {{sunset}}.",
    caption: "Highest at {{noon}}, {{altitude}}° up in the {{direction}}.",
    dots: "Small dots mark each hour.",
    dotsWithSun: "Small dots mark each hour; the large dot is where the Sun is now.",
    references: {
      both: "The thin lines are the longest day, {{longest}}, and the shortest, {{shortest}}.",
      longest: "The thin line is the longest day, {{longest}}.",
      shortest: "The thin line is the shortest day, {{shortest}}.",
    },
  },
  sky: {
    title: "The sky on this day",
    label: "Time",
    play: "Play",
    pause: "Pause",
    stops: { dawn: "Dawn", sunrise: "Sunrise", noon: "Noon", sunset: "Sunset", dark: "Dark" },
    phases: {
      night: "Full darkness",
      astronomical: "Astronomical twilight",
      nautical: "Nautical twilight",
      blue: "Blue hour",
      golden: "Golden hour",
      day: "Daytime",
    },
    above: "{{phase}}, Sun {{altitude}}° above the horizon",
    below: "{{phase}}, Sun {{altitude}}° below the horizon",
    still: "Looking toward the Sun from the seaside near Taipei, 10 minutes before sunset.",
    live: "Looking toward the Sun from the seaside near {{city}}. Drag the slider or pick a moment above to watch the sky change.",
    note: "The colors of the sky and the sunset are calculated from how <atmosphere>air scatters sunlight</atmosphere>, and the Sun and stars are placed for the local time. The clouds and waves are illustrative, and the Moon and planets are not drawn. Contrast, color, and the Milky Way are stronger than they look to the eye, and the real sky changes with clouds and air quality.",
  },
  light: {
    title: "Light through the day",
    note: "Times are local to {{city}}. The stages of twilight depend on how far the Sun is below the horizon. Golden hour and blue hour have no official definition; these are ranges commonly used by photo apps.",
    morning: "Morning",
    evening: "Evening",
    now: "Now {{time}}",
    never: "Never fully dark",
    moments: {
      morning: {
        astronomical: {
          name: "Astronomical dawn",
          text: "The Sun is 18° below the horizon. The sky starts to brighten and the faintest stars fade.",
        },
        nautical: {
          name: "Nautical dawn",
          text: "The Sun is 12° below the horizon. The sea horizon starts to show.",
        },
        civil: {
          name: "First light",
          text: "Also called civil dawn: the Sun is 6° below the horizon and you can make out things on the ground. Blue hour begins.",
        },
        blue: {
          name: "Golden hour begins",
          text: "The Sun is 4° below the horizon. Blue hour ends and the sky near the horizon turns orange.",
        },
        horizon: { name: "Sunrise", text: "The top edge of the Sun reaches the horizon." },
        golden: {
          name: "Golden hour ends",
          text: "The Sun is 6° above the horizon and its light turns white.",
        },
      },
      evening: {
        golden: {
          name: "Golden hour begins",
          text: "The Sun is 6° above the horizon and its light turns golden.",
        },
        horizon: { name: "Sunset", text: "The top edge of the Sun drops below the horizon." },
        blue: {
          name: "Blue hour begins",
          text: "The Sun is 4° below the horizon. Golden hour ends and the sky turns deep blue.",
        },
        civil: {
          name: "Civil dusk",
          text: "The Sun is 6° below the horizon. Blue hour ends, and you usually need lights for outdoor activities.",
        },
        nautical: {
          name: "Dark",
          text: "Nautical dusk: the Sun is 12° below the horizon and you can no longer see where the sea ends. Dark enough to start stargazing.",
        },
        astronomical: {
          name: "Fully dark",
          text: "Astronomical dusk: the Sun is 18° below the horizon. Best for the Milky Way and faint stars.",
        },
      },
    },
  },
  noon: {
    title: "How high is the noon Sun?",
    note: "Noon here is when the Sun is highest. Clocks show one time for a whole time zone, and some places move them forward an hour in summer. The Earth's axis is tilted and its speed around the Sun varies too, so noon is usually not at 12:00. Between the tropics the Sun passes overhead on two days a year and shadows all but vanish: the zero shadow days. The days around them are nearly the same.",
    summary:
      "The Sun is highest at {{time}}, {{altitude}}° up. A 1\u2011meter pole casts a shadow {{shadow}} long, pointing {{direction}}.",
    overhead:
      "At {{time}} the Sun is almost straight overhead, {{altitude}}° up. A 1\u2011meter pole casts a shadow {{shadow}}.",
    length: "{{centimeters}}\u00a0cm",
    none: "shorter than 1\u00a0cm",
    shortest: "Shortest noon shadow in {{year}}",
    longest: "Longest noon shadow in {{year}}",
    altitude: "Sun {{altitude}}° up",
  },
  year: {
    title: "Sunrise and sunset in {{year}}",
    note: "Time of day runs from top to bottom and the date from left to right. The bright part is daylight, and it gets darker towards the edges.",
    hint: "Click any day on the chart, or use the arrow keys, to change the date.",
    slider: "Choose a date",
    label: "Sunrise, sunset and full darkness in {{city}} for every day of {{year}}.",
    day: "Daylight",
    extremes: {
      earliestSunrise: "Earliest sunrise",
      latestSunrise: "Latest sunrise",
      earliestSunset: "Earliest sunset",
      latestSunset: "Latest sunset",
      longestDay: "Longest day",
      shortestDay: "Shortest day",
    },
    clock:
      "Times follow the clock in use on that day, so sunrise and sunset jump by an hour when daylight saving time starts or ends.",
  },
  month: {
    title: "Sunrise and sunset times for {{month}}",
    note: "Times are local to {{city}}, rounded to the nearest minute. Daylight is worked out before rounding, so it can differ by a minute from the times shown.",
    navigation: "Change month",
    previous: "Previous month",
    next: "Next month",
    date: "Date",
    sunrise: "Sunrise",
    sunset: "Sunset",
    daylight: "Daylight",
  },
  faq: {
    title: "Common questions",
    firstLight: {
      question: "Is first light the same as sunrise?",
      answer:
        "No, first light comes before sunrise. It <museum>usually means civil dawn</museum>, when the center of the Sun is still 6° below the horizon but the sky is already bright enough to see the ground. In the subtropics the Sun appears about 25 minutes later; at higher latitudes it takes longer.",
    },
    definition: {
      question: "Why does the Sun come up later than the time shown?",
      answer:
        "Most likely a mountain or a building is in the way. Sunrise and sunset are <usno>when the top edge of the Sun is on the horizon</usno>, assuming a flat horizon with nothing blocking the view. For places in Taiwan such as Alishan, see <spots>times that take the mountains into account</spots>. The higher you stand, the farther you can see, and the earlier the Sun appears. The air also bends light, so at the moment of sunrise <hko>the center of the Sun is still about 0.8° below the horizon</hko>.",
    },
    golden: {
      question: "When are golden hour and blue hour?",
      answer:
        "Golden hour is around sunrise and sunset, when sunlight is low and warm. Blue hour is when the Sun is just below the horizon and the sky turns deep blue. Neither <golden>golden hour</golden> nor <blue>blue hour</blue> has an official definition. Here we use <photopills>the ranges common in photo apps</photopills>: golden hour is while the Sun is between 6° above and 4° below the horizon, and blue hour is while it is between 4° and 6° below. Clouds and air quality change the actual colors.",
    },
    dark: {
      question: "How long after sunset does it get dark?",
      answer:
        "It depends on latitude and season; the times above are for the city you chose. In Taipei, <usno>you usually need lights for outdoor activities</usno> 23 to 26 minutes after sunset, it is dark enough to start stargazing after 49 to 57 minutes, and the sky is fully dark after 1 h 16 min to 1 h 29 min. It takes longer at higher latitudes: in London, the sky never gets fully dark from late May to late July.",
    },
    solstice: {
      question: "Why isn't the earliest sunset on the shortest day?",
      answer:
        "Because clocks and the Sun do not keep the same time. From mid-November to early February, <usno>the Sun is due south a few seconds to half a minute later each day</usno>, which pushes both sunrise and sunset later. How far apart they are depends on latitude. In Taipei the earliest sunset is in late November and the latest sunrise is in mid-January, while the shortest day is the winter solstice. Its date is listed with the other <terms>solar terms</terms>.",
    },
  },
  sources: {
    title: "Sources and limits",
    engine:
      "Times are calculated by this site with astronomical formulas and checked against <engine>Astronomy Engine</engine>, the <usno>U.S. Naval Observatory</usno> and the Taipei Astronomical Museum's <almanac>2027 almanac</almanac>. Calculated for the museum's own location, 99% of the 3,000 or so times in the almanac match to the minute and the rest differ by one. Each city here is a single point downtown, so times can differ by about a minute from the almanac and from Taiwan's <cwa>Central Weather Administration</cwa>. The days the Sun passes over Hong Kong were also checked against those the <hko>Hong Kong Observatory</hko> published for 2025 to 2028; they can differ by a day because the exact location is different.",
    limits:
      "Mountains, buildings and elevation are not taken into account. The bending of light also changes with the weather, so <accuracy>even with a clear horizon the actual time can be off by a minute or more</accuracy>.",
    links:
      "To find out what to look for after dark, see <tonight>tonight's sky</tonight>, <stargazing>whether tonight is good for stargazing</stargazing> and <moon>when the Moon rises</moon>.",
  },
} satisfies typeof zhTW;
