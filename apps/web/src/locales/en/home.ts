import type zhTW from "../zh-TW/home";

export default {
  meta: {
    title: "Skywell | Tonight's sky, planets and Moon phase",
    description:
      "A live star chart for your city tonight, with sunset, darkness, Moon phase and which planets you can see.",
  },
  title: {
    live: "The sky over {{city}} right now",
    tonight: "Tonight's sky over {{city}}",
  },
  summary: {
    darkNight:
      "On the night of {{date}}, the Sun sets in {{city}} at {{sunset}} and the sky is fully dark by {{duskEnd}}.",
    brightNight:
      "On the night of {{date}}, the Sun sets in {{city}} at {{sunset}} and the sky never gets fully dark.",
    moon: "The Moon is in its {{phase}} phase, {{percent}}% lit.",
    planets: "You can see {{planets}} tonight.",
    noPlanets: "No planets are easy to see tonight.",
  },
  cloud: {
    good: "Tonight is good for stargazing: the clearest time is {{window}}, with {{cloud}}% cloud cover on average.",
    mixed:
      "Tonight is hit or miss for stargazing: the clearest time is {{window}}, with {{cloud}}% cloud cover on average.",
    poor: "Tonight is not good for stargazing: cloud cover is forecast to stay at or above {{cloud}}% after dark.",
    overcast:
      "Tonight is not good for stargazing: the sky is forecast to stay fully overcast after dark.",
    details: "See clouds hour by hour",
  },
  more: "To learn the constellations, see <constellations>which ones are up tonight</constellations>. You can also check <milkyWay>whether the Milky Way is visible</milkyWay> or see <birthday>the sky the night you were born</birthday>.",
  history: {
    today: "This day in space history: <event>{{title}}</event> ({{year}}).",
    next: "Next in space history, {{date}}: <event>{{title}}</event> ({{year}}).",
    all: "See the whole year in space history",
  },
  experiments: { all: "About each experiment" },
  maps: {
    title: "Maps of space",
    moon: "Moon landing sites",
    mars: "Mars landing sites",
    solarSystem: "The solar system now",
    exoplanets: "Exoplanets",
  },
  chart: {
    label: "Star chart for {{city}}, {{date}}, {{time}}",
    moment: "The sky at {{time}} on {{date}}.",
  },
  compass: {
    start: "Turn with my phone",
    stop: "Stop turning",
    waiting: "Reading your phone's direction…",
    raised: "Lower your phone with the screen facing up to set the direction, then raise it again",
    facing: "Facing {{direction}}",
    help: "Hold your phone flat or raise it to the sky. The direction is approximate. If it seems off, wave your phone in a figure eight.",
    denied:
      "The chart can't turn without access to your phone's orientation, so north stays up. To try again on iPhone, quit your browser, come back to this page, tap the button and choose Allow. On Android, allow motion sensors in your browser's site settings.",
    unavailable: "This device doesn't report a direction, so the chart can't turn. North stays up.",
  },
  times: {
    title: "Tonight's times",
    note: "Shown in {{city}} local time. The sky is fully dark once the Sun is 18° below the horizon; first light is when it climbs back to 18°.",
    sunset: "Sunset",
    duskEnd: "Fully dark",
    dawnStart: "First light",
    sunrise: "Sunrise",
    moonrise: "Moonrise",
    moonset: "Moonset",
    none: "Not tonight",
  },
  planets: {
    title: "Planets visible tonight",
    note: "The best time is when the planet is highest while the sky is dark. For magnitude, lower numbers are brighter.",
    name: "Planet",
    bestTime: "Best time",
    direction: "Direction",
    altitude: "Altitude",
    magnitude: "Magnitude",
    empty: "No planet climbs above 10° while the sky is dark tonight.",
    guide: "See when each planet is up",
    map: "See where the planets are in the solar system now",
  },
} satisfies typeof zhTW;
