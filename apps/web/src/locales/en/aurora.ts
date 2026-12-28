import type zhTW from "../zh-TW/aurora";

export default {
  meta: {
    title: "Aurora forecast: Kp index, probability map and the next three nights",
    description:
      "Geomagnetic activity now, the Kp index every 3 hours for the next three days, aurora probability maps for both hemispheres, and darkness and moonlight for the next three nights in Yellowknife, Fairbanks, Iceland, Tromsø and more, plus a 27-day outlook. Compiled from NOAA data.",
  },
  name: "Aurora forecast",
  answer: {
    now: {
      quiet: "Geomagnetic activity is quiet right now, at Kp {{kp}}.",
      unsettled: "Geomagnetic activity is slightly unsettled right now, at Kp {{kp}}.",
      active: "Geomagnetic activity is elevated right now, at Kp {{kp}}.",
      storm: "A geomagnetic storm is under way at Kp {{kp}}, rated {{scale}} ({{storm}}).",
    },
    peak: "The forecast for the next three days peaks at Kp {{kp}} on {{when}}.",
    peakStorm:
      "The forecast for the next three days peaks at Kp {{kp}}, rated {{scale}} ({{storm}}), on {{when}}.",
    peakQuiet: "The next three days are forecast to stay quiet, with Kp no higher than {{kp}}.",
    peakSame: "It is not forecast to go above Kp {{kp}} in the next three days.",
    when: "{{date}} from {{start}} to {{end}} UTC",
    whenNextDay: "{{date}} from {{start}} to {{end}} UTC the next day",
    missingKp:
      "The Kp forecast is unavailable right now. Try again in a few minutes, or go straight to <forecast>NOAA's 3-day forecast</forecast>.",
    missing:
      "Aurora data is unavailable right now. Try again in a few minutes, or go straight to NOAA's <map>probability map</map> and <forecast>3-day forecast</forecast>. We work out the hours of darkness ourselves, so those are still listed below.",
  },
  map: {
    navigation: "Map hemisphere",
    hemispheres: { north: "Northern", south: "Southern" },
    label: {
      north:
        "Map centered on the North Pole showing the probability of aurora at {{time}} UTC, where it is dark, and the locations of {{places}}.",
      south:
        "Map centered on the South Pole showing the probability of aurora at {{time}} UTC, where it is dark, and the locations of {{places}}.",
    },
    caption:
      "Probability of aurora on {{date}} at {{time}} UTC. The model only looks about an hour ahead.",
    highest: "The highest probability reaches {{percent}}%.",
    low: "The probability is below 5% everywhere in this hemisphere.",
    probability: "Probability of aurora (%)",
    dark: "Dark now",
    missing:
      "The probability map is unavailable right now. Try <map>NOAA's own map</map> in the meantime.",
  },
  nights: {
    title: "The next three nights in {{place}}",
    note: {
      behind: "Times are local to {{place}} ({{utcOffset}}).",
      ahead: "Times are local to {{place}} ({{utcOffset}}).",
    },
    noteWithChange: {
      behind:
        "Times are local to {{place}} ({{utcOffset}}, changing to {{nextUtcOffset}} on {{date}}).",
      ahead:
        "Times are local to {{place}} ({{utcOffset}}, changing to {{nextUtcOffset}} on {{date}}).",
    },
    picker: "Aurora destinations",
    chance: {
      north:
        "The model puts the probability of aurora over {{place}} at {{overhead}}% for {{time}}, and at up to {{poleward}}% within 5 degrees of latitude to the north.",
      south:
        "The model puts the probability of aurora over {{place}} at {{overhead}}% for {{time}}, and at up to {{poleward}}% within 5 degrees of latitude to the south.",
    },
    chanceSame: {
      north:
        "The model puts the probability of aurora over {{place}} at {{overhead}}% for {{time}}, and no higher within 5 degrees of latitude to the north.",
      south:
        "The model puts the probability of aurora over {{place}} at {{overhead}}% for {{time}}, and no higher within 5 degrees of latitude to the south.",
    },
    distant: "A distant aurora shows up low in the sky, near the horizon.",
    daylight: "The sky there is too bright right now to see one.",
    now: "Now",
    dark: "Dark",
    range: "{{start}} to {{end}}",
    rangeNextDay: "{{start}} to {{end}} (next day)",
    rangeAfterMidnight: "Next day, {{start}} to {{end}}",
    until: "Until {{end}}",
    allDay: "Dark all day",
    none: "Never dark enough to see an aurora",
    allNone: "It does not get dark enough to see an aurora on any of the next three nights.",
    kp: "Highest Kp",
    kpStorm: "{{kp}} ({{scale}})",
    kpPartial: "Forecast ends before dawn",
    kpNone: "No forecast yet",
    kpMissing: "Unavailable",
    moon: "Moon",
    moonAll: "{{percent}}% lit, up throughout",
    moonPart: "{{percent}}% lit, up part of the time",
    moonNone: "Below the horizon",
    rules:
      "Dark means the Sun is at least 12 degrees below the horizon. The highest Kp covers only the dark hours still to come. The brighter the Moon, the harder it is to see a faint aurora.",
  },
  kp: {
    title: "Kp index every 3 hours",
    note: "Times are in UTC. Kp runs from 0 to 9. Higher numbers mean stronger geomagnetic activity, and 5 or more is a storm.",
    label:
      "Bar chart of the Kp index from {{from}} to {{to}}, one bar every 3 hours, split into observed and forecast. The highest value of each day is listed below the chart.",
    bar: "{{date}}, {{start}} to {{end}}: Kp {{kp}} ({{status}})",
    now: "Now",
    observed: "Observed",
    forecast: "Forecast, including estimates for today",
    stormLine: "Kp 5, storm level",
    daily: "Highest Kp each day",
    dailyPeriod: "{{start}} to {{end}}",
    dailyStatus: { observed: "Observed", forecast: "Forecast" },
    dailyUntil: "Forecast ends at {{time}}",
  },
  outlook: {
    title: "Outlook for the coming weeks",
    note: "Each cell shows the highest Kp expected that day, using UTC dates. The outlook gets less reliable further ahead, and sudden eruptions on the Sun cannot be predicted this early.",
    answer:
      "As of {{issued}}, NOAA expected the highest Kp through {{end}} to be {{kp}}, on {{days}}.",
    answerMany:
      "As of {{issued}}, NOAA expected the highest Kp through {{end}} to be {{kp}}, reached on {{count}} days.",
    range: "{{start}} to {{end}}",
    highest: "Highest days",
    rotation:
      "The outlook is updated weekly. The Sun rotates about once every 27 days, and the areas behind geomagnetic disturbances <rotation>sometimes last for several rotations</rotation>, so activity can pick up again when they come back around.",
    missing:
      "The outlook is unavailable right now. Try <outlook>NOAA's 27-day outlook</outlook> in the meantime.",
  },
  faq: {
    title: "Common questions",
    taiwan: {
      question: "Can you see the aurora from Taiwan?",
      answer:
        "No, the aurora is not visible from Taiwan. Even in the strongest storms (G5), <scale>it typically reaches only as far as about 40 degrees geomagnetic latitude</scale>, and Taipei is at about 16. During the powerful storm of May 2024, <may>people saw it in northern Mexico, but not in Taiwan</may>.",
    },
    kp: {
      question: "What is the Kp index?",
      answer:
        "Kp is a worldwide measure of geomagnetic activity, from 0 to 9. The higher it is, <tips>the brighter the aurora usually gets and the farther it moves from the poles</tips>. <scale>Kp 5 and above is a geomagnetic storm</scale>, rated G1 to G5. Right under the auroral zone, though, <low>Kp 3 or 4 can already put on a fine show</low>.",
    },
    when: {
      question: "What time of year and night is best?",
      answer:
        "Around September and March, between 10 pm and 2 am local time. <equinox>The solar wind affects Earth's magnetic field more easily around the equinoxes</equinox>, and <midnight>the aurora is usually at its best near midnight</midnight>. Winter nights are long but often cloudier. In summer it never gets dark at high latitudes, so there is no aurora to see.",
    },
    color: {
      question: "Will I see the colors in the photos?",
      answer:
        "Only when the aurora is bright. A faint one looks grayish white. <eye>Your eyes need enough light to make out the green and red</eye>, while cameras are more sensitive, so photos often look more vivid than the real thing. <height>The green comes from oxygen about 100 km up, and the red from oxygen higher still</height>.",
    },
  },
  sources: {
    title: "Sources and limits",
    noaa: "Compiled by this site from public data of the NOAA Space Weather Prediction Center. This is not an official forecast. For the official pages, see the <forecast>3-day Kp forecast</forecast>, the <map>aurora probability map</map> and the <outlook>27-day outlook</outlook>.",
    updatedKp:
      "The Kp forecast was retrieved on {{date}} at {{time}} UTC and is shown here as whole numbers, following NOAA's scale.",
    updatedMap: "The probability model uses solar wind measured on {{date}} at {{time}} UTC.",
    computed:
      "Hours of darkness and the Moon are computed with <engine>Astronomy Engine</engine>. Coastlines are from the public domain <naturalEarth>Natural Earth</naturalEarth>.",
    limits:
      "Weather, light pollution and terrain are not taken into account. Clouds hide the aurora, so check the local forecast before you head out.",
  },
  places: {
    yellowknife: "Yellowknife",
    fairbanks: "Fairbanks",
    reykjavik: "Reykjavík",
    tromso: "Tromsø",
    abisko: "Abisko",
    rovaniemi: "Rovaniemi",
    queenstown: "Queenstown",
    hobart: "Hobart",
  },
  stormScales: {
    G1: "minor geomagnetic storm",
    G2: "moderate geomagnetic storm",
    G3: "strong geomagnetic storm",
    G4: "severe geomagnetic storm",
    G5: "extreme geomagnetic storm",
  },
} satisfies typeof zhTW;
