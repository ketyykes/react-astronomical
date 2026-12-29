import type zhTW from "../zh-TW/aurora";

export default {
  meta: {
    title: "Can you see the aurora tonight? Forecast, best months and Kp index",
    description:
      "Pick one of 18 places, including Yellowknife, Fairbanks, Iceland and Tromsø, to see whether the aurora may be visible tonight, which months are best and how high the Kp index has to be. With live geomagnetic activity, probability maps and a 27-day outlook, compiled from NOAA and other public data.",
  },
  name: "Aurora forecast",
  title: "Can you see the aurora from {{place}} tonight?",
  intro: "Pick a place to see its chances tonight.",
  picker: "Place",
  answer: {
    headline: {
      good: "There is a good chance.",
      fair: "There is a chance.",
      low: "It is unlikely.",
      slim: "It is very unlikely.",
      cloudy: "Clouds will probably hide it.",
      unknown: "We cannot tell yet.",
      none: "No, it does not get dark enough tonight.",
    },
    kp: {
      forecast: "The highest Kp forecast for the dark hours is {{kp}}. ",
      nowcast: "Kp has already reached {{kp}}. ",
      warning: "NOAA has warned that Kp may reach {{kp}} during the dark hours. ",
    },
    reach: {
      overhead: "That brings the auroral oval over {{place}}.",
      near: "That leaves the edge of the auroral oval about {{km}} km from {{place}}, so an aurora may show up low in the {{direction}}.",
      distant:
        "That leaves the edge of the auroral oval about {{km}} km from {{place}}, so only a bright aurora would show up low in the {{direction}}.",
      beyond:
        "That leaves the edge of the auroral oval about {{km}} km from {{place}}, which is too far. It takes at least Kp {{needed}} for an aurora to show up low in the {{direction}}.",
    },
    poleward: { north: "north", south: "south" },
    dim: "At Kp 2 or below, though, the aurora is usually dim and not very active.",
    clouds: {
      good: "The clearest hours, local time, are {{window}}, with {{cloud}}% cloud on average.",
      mixed:
        "There are gaps in the clouds. The clearest hours, local time, are {{window}}, with {{cloud}}% cloud on average.",
      poor: "Cloud cover stays above {{cloud}}% through the dark hours.",
      overcast: "It is forecast to be fully overcast through the dark hours.",
      unknown:
        "There is not enough of a cloud forecast right now, so clouds are not taken into account. Check the local forecast before you head out.",
    },
    season: "Nights in {{place}} get dark enough again in {{start}}.",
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
    title: "{{place}}: the next three nights",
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
    chances: {
      good: "Good chance",
      fair: "Some chance",
      low: "Unlikely",
      slim: "Very unlikely",
      cloudy: "Too cloudy",
      unknown: "Cannot tell",
    },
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
    rangeAfterMidnight: "{{start}} to {{end}} the next day",
    until: "Until {{end}}",
    allDay: "Dark all day",
    none: "Never dark enough to see an aurora",
    allNone: "It does not get dark enough to see an aurora on any of the next three nights.",
    kp: "Highest Kp",
    kpStorm: "{{kp}} ({{scale}})",
    kpWarning: "NOAA warning",
    kpNowcast: "Live estimate",
    partial: "Forecast ends before dawn",
    kpNone: "No forecast yet",
    missing: "Unavailable",
    cloud: "Clouds",
    cloudLeast: "Clearest {{window}}, {{cloud}}% on average",
    cloudAbove: "Above {{cloud}}% throughout",
    cloudFull: "100% throughout",
    cloudNone: "No forecast yet",
    moon: "Moon",
    moonAll: "{{percent}}% lit, up throughout",
    moonPart: "{{percent}}% lit, up part of the time",
    moonNone: "Below the horizon",
    rules:
      "Dark means the Sun is at least 12 degrees below the horizon. The highest Kp and the clouds cover only the dark hours still to come, and clouds are rated as on the <stargazing>stargazing weather</stargazing> page. The brighter the Moon, the harder it is to see a faint aurora. See the <moon>Moon calendar</moon> for nights without moonlight.",
  },
  months: {
    title: "Best months for {{place}}",
    note: "Above, how many hours a night it is dark in the middle of each month. Below, the average cloud cover at night.",
    season: "From {{start}} to {{end}}, nights have at least 2 hours of darkness.",
    allYear: "It gets dark at night all year round, and nights are longest in {{month}}.",
    clearest: "Nights are clearest in {{months}}, with about {{cloud}}% cloud on average.",
    uniform: "Cloud cover is much the same every month, with about {{cloud}}% at night on average.",
    storms:
      "Stronger auroras are more common in spring and fall. In <gfz>records from {{from}} to {{to}}</gfz>, about one day in four reached storm level in March, April, September and October, compared with one in seven in December.",
    dark: "Darkness per night (hours)",
    cloud: "Average cloud cover at night (%)",
    month: "{{month}}",
    parts: { early: "early {{month}}", mid: "mid-{{month}}", late: "late {{month}}" },
  },
  compare: {
    title: "Comparing {{count}} popular places",
    note: "Pick a place to see its chances tonight. The season covers the days with at least 2 hours of darkness. The last two columns give the Kp at which an aurora may show up low in the sky, and high overhead. A 0 means there is a chance even when activity is quiet. These are averages, and individual nights will differ.",
    place: "Place",
    season: "Season",
    cloud: "Clearest months",
    horizon: "Low",
    overhead: "High",
    range: "{{start}} to {{end}}",
    allYear: "All year",
    uniform: "All similar",
    cloudValue: "about {{cloud}}%",
  },
  kp: {
    title: "Geomagnetic activity now",
    note: "Kp runs from 0 to 9. Higher numbers mean stronger geomagnetic activity, and 5 or more is a storm. The chart has one bar every 3 hours, with times in UTC.",
    activity: {
      quiet: "Geomagnetic activity is quiet right now, at Kp {{kp}}.",
      unsettled: "Geomagnetic activity is slightly unsettled right now, at Kp {{kp}}.",
      active: "Geomagnetic activity is elevated right now, at Kp {{kp}}.",
      storm: "A geomagnetic storm is under way at Kp {{kp}}, rated {{scale}} ({{storm}}).",
    },
    recent: "It reached Kp {{kp}} in the past 6 hours.",
    recentStorm: "It reached Kp {{kp}} in the past 6 hours, rated {{scale}} ({{storm}}).",
    warning: "A NOAA warning is in effect: Kp may reach {{kp}} before {{until}}.",
    warningStorm:
      "A NOAA warning is in effect: Kp may reach {{kp}}, rated {{scale}} ({{storm}}), before {{until}}.",
    until: "{{time}} UTC on {{date}}",
    warningsMissing: "NOAA's warnings are unavailable right now.",
    peak: "The forecast for the next three days peaks at Kp {{kp}} on {{when}}.",
    peakStorm:
      "The forecast for the next three days peaks at Kp {{kp}}, rated {{scale}} ({{storm}}), on {{when}}.",
    peakQuiet: "The next three days are forecast to stay quiet, with Kp no higher than {{kp}}.",
    peakSame: "It is not forecast to go above Kp {{kp}} in the next three days.",
    when: "{{date}} from {{start}} to {{end}} UTC",
    whenNextDay: "{{date}} from {{start}} to {{end}} UTC the next day",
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
    where: {
      question: "Where is it easiest to see the aurora?",
      answer:
        "Inland North America has an edge, in places such as Yellowknife, Churchill and Fairbanks: the auroral oval is close to overhead even when activity is quiet, and winter nights average 50 to 60% cloud. The oval is just as close in northern Europe, but <power>nights on the Norwegian coast and in Iceland average about 80% cloud</power>, so plan to stay longer. Tasmania and New Zealand are far from the oval, and <bom>a specialist at Australia's Bureau of Meteorology advises against visiting Tasmania just to see an aurora</bom>.",
    },
    stay: {
      question: "How many nights should I stay?",
      answer:
        "At least three. <fairbanks>Fairbanks' tourism bureau says that visitors who stay three nights or more in the season, and go out late in the evening, have a better than 90% chance</fairbanks>. <nwt>The tourism office of Canada's Northwest Territories puts it at 98% over three nights</nwt>. Those are figures from tourism offices, and places with more clouds call for more nights.",
    },
    kp: {
      question: "What is the Kp index, and how high does it have to be?",
      answer:
        "Kp is a worldwide measure of geomagnetic activity, from 0 to 9. The higher it is, <tips>the brighter the aurora usually gets and the farther it moves from the poles</tips>. <scale>5 and above is a geomagnetic storm</scale>. How much you need depends on the place. In Yellowknife you may see a dim aurora even at Kp 1 or 2, while in Hobart <limit>it takes at least Kp 3 to see one low in the sky</limit>.",
    },
    when: {
      question: "What time of night is best?",
      answer:
        "Between 10 pm and 2 am local time. <midnight>The aurora is most active within an hour or two of midnight</midnight>. When activity is strong, it can also show up in the evening and early morning.",
    },
    color: {
      question: "Will I see the colors in the photos?",
      answer:
        "Only when the aurora is bright. A faint one looks grayish white. <eye>Your eyes need enough light to make out the green and red</eye>, while cameras are more sensitive, so photos often look more vivid than the real thing. <height>The green comes from oxygen about 100 km up, and the red from oxygen higher still</height>.",
    },
  },
  sources: {
    title: "Sources and limits",
    noaa: "Compiled by this site from public data of the NOAA Space Weather Prediction Center. This is not an official forecast. For the official pages, see the <forecast>3-day Kp forecast</forecast>, the <now>live Kp estimate</now>, the <warnings>warnings</warnings>, the <map>aurora probability map</map> and the <outlook>27-day outlook</outlook>.",
    method:
      "The chances are this site's own judgment. According to NOAA, <tips>the equatorward edge of the auroral oval is at about 66 degrees geomagnetic latitude at Kp 0 and moves about 2 degrees toward the equator with each step of Kp</tips>. We count an aurora within 7 degrees of that edge as possibly visible low in the sky, which agrees with <limit>the table of Australia's Bureau of Meteorology</limit>. Geomagnetic latitudes are calculated with <aacgm>AACGM-v2</aacgm>.",
    clouds:
      "Hourly cloud forecasts are from <met>MET Norway</met> (CC BY 4.0). Monthly averages at night are from <power>NASA POWER</power> for 2001 to 2025, and storm days are counted from <gfz>the Kp index of GFZ in Germany</gfz> (CC BY 4.0).",
    updatedKp:
      "The Kp forecast was retrieved on {{date}} at {{time}} UTC and is shown here as whole numbers, following NOAA's scale.",
    updatedMap: "The probability model uses solar wind measured on {{date}} at {{time}} UTC.",
    updatedClouds: "The cloud forecast was updated on {{date}} at {{time}} UTC.",
    computed:
      "Hours of darkness and the Moon are computed with <engine>Astronomy Engine</engine>. Coastlines are from the public domain <naturalEarth>Natural Earth</naturalEarth>.",
    limits:
      "The position of the auroral oval is an average, and individual nights will differ. Monthly cloud cover is averaged over a wide area, so it cannot show differences between valleys. Light pollution, terrain and local transport are not taken into account.",
  },
  countries: {
    canada: "Canada",
    usa: "United States",
    iceland: "Iceland",
    norway: "Norway",
    sweden: "Sweden",
    finland: "Finland",
    greenland: "Greenland",
    newZealand: "New Zealand",
    australia: "Australia",
  },
  places: {
    yellowknife: "Yellowknife",
    whitehorse: "Whitehorse",
    churchill: "Churchill",
    banff: "Banff",
    fairbanks: "Fairbanks",
    reykjavik: "Reykjavík",
    vik: "Vík",
    tromso: "Tromsø",
    lofoten: "Lofoten",
    alta: "Alta",
    abisko: "Abisko",
    kiruna: "Kiruna",
    rovaniemi: "Rovaniemi",
    ivalo: "Ivalo",
    kangerlussuaq: "Kangerlussuaq",
    queenstown: "Queenstown",
    "stewart-island": "Stewart Island",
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
