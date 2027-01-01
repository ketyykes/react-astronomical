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
    night: {
      coming: "The night of {{date}} is dark from {{period}}, local time.",
      now: "It is already dark there, until {{end}} local time.",
      allDay: "It is dark there all day.",
    },
    kp: {
      forecast: "Kp up to {{kp}}",
      nowcast: "Kp already at {{kp}}",
      warning: "a NOAA warning that Kp may reach {{kp}}",
      warningNow: "a NOAA warning that Kp may reach {{kp}} (now {{now}})",
      warningReached: "a NOAA warning for Kp {{kp}} still in effect (now {{now}})",
    },
    best: {
      whole: "Chances are much the same all night: {{kp}}, with {{cloud}}% cloud on average.",
      part: "The best stretch is {{window}}: {{kp}}, with {{cloud}}% cloud on average.",
      wholeNoCloud: "Chances are much the same all night: {{kp}}.",
      partNoCloud: "The best stretch is {{window}}: {{kp}}.",
      slim: "The forecast for the night: {{kp}}.",
      cloudy: {
        whole: "It is cloudy all night, with {{cloud}}% cloud on average, and {{kp}}.",
        known:
          "All the hours forecast so far are cloudy, with {{cloud}}% cloud on average, and {{kp}}.",
        part: "The best stretch would be {{window}} ({{kp}}), but cloud cover averages {{cloud}}% then.",
      },
    },
    reach: {
      overhead: "At Kp {{kp}}, the auroral oval reaches over {{place}}.",
      near: "At Kp {{kp}}, the edge of the auroral oval is about {{km}} km from {{place}}, so an aurora may show up in the {{direction}}ern sky.",
      distant:
        "At Kp {{kp}}, the edge of the auroral oval is about {{km}} km from {{place}}, so only a bright aurora would show up low in the {{direction}}.",
      beyond:
        "At Kp {{kp}}, the edge of the auroral oval is about {{km}} km from {{place}}, which is too far. It takes at least Kp {{needed}} for an aurora to show up low in the {{direction}}.",
    },
    poleward: { north: "north", south: "south" },
    dim: "At Kp 2 or below, though, the aurora is usually dim and not very active.",
    moon: {
      none: "There is no moonlight then.",
      all: "The Moon is up then, {{percent}}% lit.",
      part: "The Moon is up for part of that time, {{percent}}% lit.",
      allBright: "The Moon is up then, {{percent}}% lit, and may wash out a faint aurora.",
      partBright:
        "The Moon is up for part of that time, {{percent}}% lit, and may wash out a faint aurora.",
    },
    unknownClouds:
      "The cloud forecast is unavailable right now, so clouds are not taken into account. Check the local forecast before you head out.",
    partialKp: "The Kp forecast does not cover the whole night yet. All we know so far is {{kp}}.",
    partialClouds:
      "The cloud forecast does not cover the whole night yet. So far it averages {{cloud}}%.",
    futureClouds: "The cloud forecast does not reach this night yet.",
    kpMeaning:
      "Kp measures geomagnetic activity worldwide on a scale from 0 to 9. The higher it is, the easier it gets to see an aurora.",
    season: "Nights in {{place}} get dark enough again in {{start}}.",
    missingKp:
      "The Kp forecast is unavailable right now. Try again in a few minutes, or go straight to <forecast>NOAA's 3-day forecast</forecast>.",
    missing:
      "Aurora data is unavailable right now. Try again in a few minutes, or go straight to NOAA's <map>probability map</map> and <forecast>3-day forecast</forecast>. We work out the hours of darkness ourselves, so those are still listed below.",
  },
  sky: {
    label: "The sky seen from {{place}}; use the arrow keys to look around",
    slider: "Kp",
    kp: "Kp {{kp}}",
    kpTonight: "Kp {{kp}} (forecast)",
    kpExample: "Kp {{kp}} (example only)",
    facing: "Facing {{direction}}",
    caption:
      "To the eye, an aurora is usually fainter and paler than this. The position of the auroral oval and the stars are calculated for {{place}}; the shape of the aurora, the trees and the lake are illustrative, and clouds and the Moon are left out. Change Kp to see the oval move, and drag to look around.",
    notDark: "The sky does not actually get dark enough on this night to look like this.",
    photo: {
      overhead:
        "Illustration: at Kp {{kp}} the auroral oval is above {{place}}. This is a dark sky without clouds.",
      near: "Illustration: at Kp {{kp}} the aurora seen from {{place}} is not overhead but in the {{direction}}ern sky.",
      distant:
        "Illustration: at Kp {{kp}} only a bright aurora would show up like this, low in the {{direction}}, from {{place}}.",
      beyond:
        "Illustration: at Kp {{kp}} the auroral oval is too far from {{place}}, leaving only stars.",
    },
  },
  map: {
    title: "Where the aurora is now",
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
    best: "Best stretch: {{window}}, Kp {{kp}}, {{cloud}}% cloud",
    bestNoCloud: "Best stretch: {{window}}, Kp {{kp}}",
    bestCloudy: "Best stretch would be {{window}} (Kp {{kp}}), but it is {{cloud}}% cloudy",
    kp: "Highest Kp",
    kpStorm: "{{kp}} ({{scale}})",
    kpWarning: "NOAA warning",
    kpNowcast: "Live estimate",
    partial: "Forecast ends before dawn",
    kpNone: "No forecast yet",
    missing: "Unavailable",
    cloud: "Average cloud cover",
    cloudNone: "No forecast yet",
    moon: "Moon",
    moonAll: "{{percent}}% lit, up throughout",
    moonPart: "{{percent}}% lit, up part of the time",
    moonNone: "Below the horizon",
    rules:
      "Dark means the Sun is at least 12 degrees below the horizon, and hours already past are left out. The chances compare Kp with cloud cover hour by hour. As on the <stargazing>stargazing weather</stargazing> page, below 30% counts as clear and 70% or more as hidden by clouds. If the good hours last less than 2 hours, or only a NOAA warning supports them, we call it some chance at most. The brighter the Moon, the harder it is to see a faint aurora. See the <moon>Moon calendar</moon> for nights without moonlight.",
  },
  months: {
    title: "Best months for {{place}}",
    note: "The top row shows how many hours a night it is dark in the middle of each month, and the bottom row the average cloud cover at night. The best months are highlighted.",
    best: "The best time to go is {{months}}: on average, expect roughly {{hours}} of every 8 hours to be both dark and clear.",
    season: "From {{start}} to {{end}}, nights have at least 2 hours of darkness.",
    allYear: "It gets dark at night all year round, and nights are longest in {{month}}.",
    storms:
      "Stronger auroras are more common in spring and fall. In <gfz>records from {{from}} to {{to}}</gfz>, about one day in six reached storm level in March, April, September and October, compared with one in eleven in December. <alaska>The University of Alaska also suggests</alaska> going somewhere with clear skies around March or September.",
    source:
      "Average cloud cover comes from <power>NASA POWER's record for this place</power>, 2001 to 2025.",
    dark: "Darkness per night (hours)",
    cloud: "Average cloud cover at night (%)",
    month: "{{month}}",
    range: "{{start}} to {{end}}",
    and: " and ",
    parts: { early: "early {{month}}", mid: "mid-{{month}}", late: "late {{month}}" },
  },
  compare: {
    title: "Comparing {{count}} popular places",
    note: "Pick a place to see its chances tonight. The season covers the days with at least 2 hours of darkness, and clouds are the average at night in the best months. The Kp column gives the lowest Kp for some chance and for a good chance under clear skies. A 0 means there is a chance even when activity is quiet. These are averages, and individual nights will differ.",
    place: "Place",
    season: "Season",
    best: "Best months",
    cloud: "Clouds",
    kp: "Some / good chance",
    allYear: "All year",
  },
  kp: {
    title: "Geomagnetic activity now",
    note: "Kp runs from 0 to 9. Higher numbers mean stronger geomagnetic activity, and 5 or more is a storm. The chart has one bar every 3 hours, with times in UTC.",
    noteWithoutChart:
      "Kp runs from 0 to 9. Higher numbers mean stronger geomagnetic activity, and 5 or more is a storm. There is no chart because the 3-day forecast is unavailable right now.",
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
    warningReached: "NOAA's warning for Kp {{kp}} stays in effect until {{until}}.",
    until: "{{time}} UTC on {{date}}",
    warningsMissing: "NOAA's warnings are unavailable right now.",
    peak: "The forecast for the next three days peaks at Kp {{kp}} on {{when}}.",
    peakStorm:
      "The forecast for the next three days peaks at Kp {{kp}}, rated {{scale}} ({{storm}}), on {{when}}.",
    peakQuiet: "The next three days are forecast to stay quiet, with Kp no higher than {{kp}}.",
    peakSame: "It is not forecast to go above Kp {{kp}} in the next three days.",
    peakBehind:
      "The 3-day forecast has yet to take this into account and goes no higher than Kp {{kp}}.",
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
    note: "Each cell shows the highest Kp expected that day, using UTC dates. The outlook gets less reliable further ahead, and sudden eruptions on the Sun cannot be predicted this early. For the next few days, use the three-day forecast above.",
    answer:
      "As of {{issued}}, NOAA expected the highest Kp from {{start}} to {{end}} to be {{kp}}, on {{days}}.",
    answerMany:
      "As of {{issued}}, NOAA expected the highest Kp from {{start}} to {{end}} to be {{kp}}, reached on {{count}} days.",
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
        "No, the aurora is not visible from Taiwan. Even in the strongest storms (G5), <scale>it typically reaches only as far as about 40 degrees geomagnetic latitude</scale>, and Taipei is at about 16. During the extreme storm of May 2024, <may>people saw it in northern Mexico, but not in Taiwan (in Chinese)</may>.",
    },
    where: {
      question: "Where is it easiest to see the aurora?",
      answer:
        "Northern Canada and Alaska have an edge, in places such as Yellowknife, Churchill and Fairbanks: the auroral oval is close to overhead even when activity is quiet, and winter nights average 50 to 60% cloud. The oval is just as close in northern Europe, but <power>nights on the Norwegian coast and in Iceland average about 80% cloud</power>, so plan to stay longer. Tasmania and New Zealand are far from the oval, and <bom>a specialist at Australia's Bureau of Meteorology advises against visiting Tasmania just to see an aurora</bom>.",
    },
    stay: {
      question: "How many nights should I stay?",
      answer:
        "At least three. <fairbanks>Fairbanks' tourism bureau says that visitors who stay three nights or more in the season, and go out late in the evening, have a better than 90% chance</fairbanks>. <nwt>The tourism office of Canada's Northwest Territories puts it at 98% over three nights</nwt>. Those are figures from tourism offices, and places with more clouds call for more nights.",
    },
    kp: {
      question: "What is the Kp index, and how high does it have to be?",
      answer:
        "Kp is a worldwide measure of geomagnetic activity, from 0 to 9. The higher it is, <tips>the brighter the aurora usually gets and the farther it moves from the poles</tips>. <scale>5 and above is a geomagnetic storm</scale>. How much you need depends on the place. In Yellowknife you may see a dim aurora even at Kp 1 or 2, while in Hobart <limit>it takes at least Kp 3 to see one low in the sky</limit>; our table says 5, a safer figure.",
    },
    when: {
      question: "What time of night is best?",
      answer:
        "Between 10 pm and 2 am local time. <midnight>The aurora is most active within an hour or two of midnight</midnight>. When activity is strong, it can also show up in the evening and early morning.",
    },
    cycle: {
      question: "Can you still see auroras in years when the Sun is less active?",
      answer:
        "Yes. The Sun's activity <met>rises and falls about every 11 years, and many of the most significant space weather events took place in the decline after a peak</met>. Under the auroral oval, in places such as Yellowknife, quiet nights still have a chance; mid-latitudes, which rarely see auroras, are affected more. To see where the Sun is in its cycle now, check <noaa>NOAA's chart, updated every month</noaa>.",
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
      "The chances are this site's own judgment. According to NOAA, <tips>the equatorward edge of the auroral oval is at about 66 degrees geomagnetic latitude at Kp 0 and moves about 2 degrees toward the equator with each step of Kp</tips>. We count an aurora within 7 degrees of that edge as possibly visible low in the sky, which is close to, but more cautious than, <limit>the table of Australia's Bureau of Meteorology</limit>. Auroras at Kp 2 or below are usually dim, so they count for one level less. Geomagnetic latitudes are calculated with <aacgm>AACGM-v2</aacgm>.",
    clouds:
      "Hourly cloud forecasts are from <met>MET Norway</met> (CC BY 4.0). Monthly averages at night are from <power>NASA POWER</power> for 2001 to 2025, and storm days are counted from the last 30 years of <gfz>the Kp index of GFZ in Germany</gfz> (CC BY 4.0).",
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
