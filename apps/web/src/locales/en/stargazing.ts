import type zhTW from "../zh-TW/stargazing";

export default {
  meta: {
    title: "Is tonight good for stargazing? Cloud forecast by city",
    description:
      "See from the cloud forecast whether tonight and the next two nights are good for stargazing: when the sky is clearest, when it gets dark and whether the Moon is too bright, with cloud cover hour by hour. Covers Taipei, Hong Kong, Tokyo, Singapore, Sydney, London, New York and more.",
  },
  name: "Stargazing forecast",
  title: "Is tonight good for stargazing in {{city}}?",
  answer: {
    over: "Tonight's dark hours are over, so here is the next night.",
    tonight: "Tonight",
    next: "The next night",
    good: "{{when}} is good for stargazing in {{city}}. The clearest time is {{window}}, with {{cloud}}% cloud cover on average.",
    mixed:
      "{{when}} is hit or miss for stargazing in {{city}}. The clearest time is {{window}}, with {{cloud}}% cloud cover on average.",
    poor: "{{when}} is not good for stargazing in {{city}}: cloud cover is forecast to stay at or above {{cloud}}% while it is dark ({{window}}).",
    overcast:
      "{{when}} is not good for stargazing in {{city}}: the sky is forecast to stay fully overcast while it is dark ({{window}}).",
    tooLate: "Less than 2 hours of darkness are left, so it isn't rated good.",
    unknown:
      "There is no cloud forecast for {{city}} right now, so we can't say whether the night will be good for stargazing. Check back in a few minutes or look at a local weather forecast. We calculate the dark hours and the Moon ourselves, so they are still listed below.",
    moonlit:
      "The Moon is up during that time and {{percent}}% lit. Its light will hide the Milky Way and fainter stars, but the Moon and planets will still look good.",
    moonlitPart:
      "The Moon is up for part of that time and {{percent}}% lit. While it is up, its light will hide the Milky Way and fainter stars, but the Moon and planets will still look good.",
    moonDim: "The Moon is up during that time but only {{percent}}% lit, so it won't matter much.",
    moonDown: "The Moon is down during that time, so there is no moonlight.",
    bright:
      "The sky doesn't get fully dark on this date, so this looks at the hours when the Sun is lowest.",
    limits:
      "This is a cloud forecast. It doesn't include light pollution, haze or how clear the air is. Even without clouds, a city shows only the brighter stars.",
    updated: "Forecast updated {{date}} at {{time}} ({{city}} time).",
  },
  nights: {
    title: "Tonight and the next two nights",
    note: "Taller bars mean more cloud, and the number above each bar is cloud cover in percent. The darker background marks when it is dark, and the frame marks the clearest time. Times are local to {{city}}.",
    noteWithoutForecast:
      "The darker background marks when it is dark. Times are local to {{city}}.",
    tonight: "Tonight",
    ratings: {
      good: "Good",
      mixed: "Hit or miss",
      poor: "Not good",
      unknown: "Can't say yet",
      over: "Over",
    },
    dark: "Dark",
    notDark: "Never fully; Sun lowest {{window}}",
    best: "Clearest",
    bestValue: "{{window}}, {{cloud}}% on average",
    cloud: "Cloud",
    cloudAbove: "{{cloud}}% or more throughout",
    cloudFull: "100% throughout",
    moon: "Moon",
    moonAll: "{{percent}}% lit, up all through the dark hours",
    moonPart: "{{percent}}% lit, up for part of the dark hours",
    moonNone: "Down during the dark hours",
    partial: "The forecast only runs to {{time}}.",
    tooShort: "The forecast covers less than half of the dark hours so far.",
  },
  chart: {
    label:
      "Bar chart of hourly cloud cover from sunset to sunrise on {{date}}, marking when it is dark, the clearest time and when the Moon is up",
    best: "Clearest {{start}}–{{end}}",
    noForecast: "No cloud forecast yet",
    past: "Past",
  },
  hours: {
    summary: "Hour by hour",
    label: "Hourly cloud cover for {{date}}",
    time: "Time",
    cloud: "Cloud",
    sky: "Sky",
    moon: "Moon",
    noData: "No data",
    dark: "Dark",
    twilight: "Twilight",
    dawn: "Getting light",
    moonUp: "Up",
    moonDown: "Down",
  },
  rules: {
    title: "How nights are rated",
    good: "Cloud cover stays below 30% for at least 2 hours in a row while it is dark.",
    mixed:
      "It falls short of “Good”, but cloud cover stays below 70% for at least 30 minutes, or for all the dark time that is left.",
    poor: "Cloud cover stays at 70% or more while it is dark; breaks shorter than 30 minutes don't count.",
    cloud:
      "Cloud cover is how much of the sky is hidden by clouds: 0% is no clouds, 100% is a fully covered sky. “Dark” means the Sun is at least 12° below the horizon. Hours that have already passed don't count. The clearest time never includes hours at 70% or more.",
    moon: "Moonlight doesn't change the rating and is described separately. When the Moon is up and more than half lit, the Milky Way and fainter stars are hard to see.",
    links:
      "For when it gets dark on any day, see <sun>sunrise and sunset</sun>. To find out what to look for, see <tonight>tonight's sky</tonight>, <milkyWay>when the Milky Way is visible</milkyWay> and <meteors>upcoming meteor showers</meteors>.",
  },
  faq: {
    title: "FAQ",
    cloud: {
      question: "How much cloud is too much for stargazing?",
      answer:
        "Below 30% cloud cover is worth going out for, and that is the limit used here. The US National Weather Service calls a sky <nws>“mostly clear” when clouds cover one eighth to three eighths of it</nws>, or about 13% to 38%. Above 70%, you only see stars through gaps.",
    },
    moon: {
      question: "Is a full Moon good for stargazing?",
      answer:
        "It is good for the Moon and planets, but not for the Milky Way and faint stars. <nps>Bright moonlight reduces the number of stars you'll see</nps>. To see craters and mountains on the Moon itself, <nasa>phases other than full are better</nasa>, because the shadows stand out more. The <phases>Moon phase calendar</phases> shows when it is next full.",
    },
    light: {
      question: "How much does light pollution matter?",
      answer:
        "A lot. In an inner city, even without clouds, <bortle>the only things left to observe are the Moon, the planets, bright satellites and a few of the brightest star clusters</bortle>. <atlas>One third of humanity cannot see the Milky Way from home</atlas>. This page only looks at clouds, so for faint stars you also need a place away from city lights.",
    },
  },
  sources: {
    title: "Sources and limits",
    weather:
      "The cloud forecast is based on data from <met>MET Norway (the Norwegian Meteorological Institute)</met>, licensed under <license>CC BY 4.0</license>. We take only the cloud cover, round it, match it to each city's dark hours and rate the nights. The ratings are ours and are not endorsed by MET Norway.",
    interval:
      "Outside the Nordic region the source updates its forecast every 6 hours, and this site waits at least 3 hours before fetching it again.",
    computed: "Dark hours and the Moon are calculated with <engine>Astronomy Engine</engine>.",
    limits:
      "Forecasts can be wrong, and later nights are less certain, so check again before you go out. Light pollution, haze, how clear the air is, terrain and buildings are not taken into account.",
  },
} satisfies typeof zhTW;
