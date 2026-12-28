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
  more: "To learn the constellations, see <constellations>which ones are up tonight</constellations>. You can also see <birthday>the sky the night you were born</birthday>.",
  experiments: { all: "About each experiment" },
  chart: {
    label: "Star chart for {{city}}, {{date}}, {{time}}",
    moment: "The sky at {{time}} on {{date}}.",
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
