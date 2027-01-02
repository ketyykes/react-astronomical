import type zhTW from "../zh-TW/sky-chart";

export default {
  meta: {
    title: "The night sky at any time | Star chart by date and time",
    description:
      "Choose a city, date and time to see which planets, bright stars and constellations are up and whether the Moon is in the sky. Drag the time to watch the sky turn, for any moment from 1900 to 2100.",
  },
  name: "The sky at any time",
  title: {
    now: "The sky over {{city}} <wbr/>right now",
    at: "The sky over {{city}} <wbr/>on {{date}} <wbr/>at {{time}}",
  },
  controls: {
    label: "Choose a date",
    date: "Date",
    previous: "Previous day",
    next: "Next day",
    timeLabel: "Choose a time",
    time: "Time",
    submit: "Show",
    now: "Now",
    slider: "Drag the time",
    play: "Play",
    pause: "Pause",
    failed:
      "The star data did not load, so the chart still shows the earlier time. Please reload the page.",
  },
  answer: {
    day: "The Sun is still up, so no stars are visible.",
    bright: "The sky is still too bright for stars.",
    planets_one: "{{planets}} is up, {{moon}}.",
    planets_other: "{{planets}} are up, {{moon}}.",
    noPlanets: "No naked-eye planets are up, {{moon}}.",
    onlyLow: "No planets are high enough to see easily, {{moon}}.",
    moon: { up: "with the Moon {{percent}}% lit", down: "with no moonlight" },
    light: {
      dusk: "It is dark enough for planets and the brightest stars.",
      duskStars: "It is dark enough for the brightest stars.",
      dark: "It is dark, and most constellations are visible.",
      night: "The sky is fully dark, the best time for stars.",
    },
    moonlit: {
      dark: "It is dark, but moonlight hides the fainter stars.",
      night: "The sky is fully dark, but moonlight hides the fainter stars.",
    },
    low_one: "{{planets}} is close to the horizon and hard to see.",
    low_other: "{{planets}} are close to the horizon and hard to see.",
    lowBright_one: "{{planets}} is even brighter, but close to the horizon and easily hidden.",
    lowBright_other: "{{planets}} are even brighter, but close to the horizon and easily hidden.",
    brightest: "The brightest one is {{name}}, {{place}}, {{altitude}}° up.",
    later: "It gets dark enough at {{time}}, so drag the time forward.",
    earlier: "This night is already over, so drag the time back.",
  },
  lookUp: {
    title: "Look up from here",
    intro:
      "The same moment as the chart above. The chart flattens the whole sky into a circle; this is what you would see standing in the open and facing one way.",
    label: "The sky from the ground. Drag or use the arrow keys to look around",
    facing: "Facing {{direction}}",
    facingOverhead: "Looking straight up",
    sides: { e: "East", s: "South", w: "West", n: "North", overhead: "Overhead" },
    spin: "Turn the sky",
    stop: "Stop here",
    slider: "Time of this sky",
    note: "The Sun, Moon, planets and stars are placed by calculation for this city and time. With effects on, the color of the sky follows the height of the Sun, and the Milky Way shows up brighter than it looks to the eye. With effects off, the sky color is illustrative and the Sun is drawn larger. The Moon is {{scale}} times larger, the ground is illustrative, and clouds and city lights are left out.",
    failed:
      "The star data did not download, so the sky still shows the original direction and time. Press again to retry.",
  },
  brightest: {
    title: "Which ones are the brightest?",
    note: "Planets and stars together, from brightest to faintest; anything below 10° is left out. Light from low in the sky passes through more air and looks dimmer, and the order already allows for that. The air differs from night to night, so two of similar brightness may swap places. The numbers on the right are magnitudes before any dimming; smaller means brighter.",
    side: "in the {{direction}}",
    overhead: "nearly overhead",
    position: "{{place}}, {{altitude}}° up",
    magnitude: "magnitude {{magnitude}}",
    moving:
      "The Moon is not included. If the light is moving, it is most likely a plane or a satellite; a very bright one that moves steadily without blinking may be the <iss>International Space Station</iss> or <tiangong>China's Tiangong station</tiangong>.",
  },
  around: {
    title: "Where to look",
    note: "The numbers are altitudes, or how high above the horizon each one is; a fist at arm's length covers about 10°. For constellations it is the position of the name on the chart, which can differ by several degrees from the center used on the constellation pages. Anything too low is left out, and clouds, light pollution and obstacles are not included.",
    sides: {
      overhead: "Overhead",
      e: "East",
      s: "South",
      w: "West",
      n: "North",
    },
    item: "{{name}} {{altitude}}°",
    empty: "Nothing that stands out",
    bright: "The list appears once the sky is dark enough.",
  },
  chart: {
    label: "Star chart for {{city}} on {{date}} at {{time}}",
    moment: "The sky on {{date}} at {{time}}.",
  },
  faq: {
    title: "Common questions",
    daily: {
      question: "Why does a star rise 4 minutes earlier every day?",
      answer:
        "Because Earth moves around the Sun while it spins. One full spin brings a star back to the same place in <sidereal>23 hours 56 minutes 4 seconds</sidereal>, but the Sun takes 24 hours. So at the same time each night the sky has turned a little further than the night before, adding up to 2 hours a month. A constellation that rises at midnight now will be up in the early evening in two or three months.",
    },
    mirror: {
      question: "Why are east and west swapped compared with a map?",
      answer:
        "Because you look down at a map but up at a star chart, so left and right are reversed. To use it, turn the chart so that the direction you are facing is at the bottom: facing south, south is at the bottom, east is on your left and west is on your right.",
    },
    fewer: {
      question: "Why do I see fewer stars than on the chart?",
      answer:
        "The chart shows stars down to magnitude 4.5, which you can only see away from city lights once your eyes have adapted. <bortle>In a city center many constellations are missing stars and the faint ones disappear completely</bortle>, and moonlight or thin cloud hides even more. Start with the brightest planets and stars, then use them to find the constellations.",
    },
  },
  sources: {
    title: "Sources and limits",
    stars:
      "Stars and constellation lines come from <celestial>d3-celestial</celestial>, and the positions of the Sun, Moon and planets from <engine>Astronomy Engine</engine>. When you drag the time, your browser works out the sky from Earth's rotation; the result is within 0.02° of a direct calculation.",
    brightness:
      "Star brightness comes from the <hyg>HYG 4.1 catalog</hyg> (<license>CC BY-SA 4.0</license>), and planet brightness from Astronomy Engine. Dimming near the horizon uses the <extinction>average for sea level</extinction>: about 0.28 magnitudes for a star overhead, and more the lower it is. For variable stars such as Betelgeuse and Antares, the average brightness is used.",
    limits:
      "Refraction, the motion of the stars themselves, terrain and weather are not included. For clouds tonight, check the <stargazing>stargazing forecast</stargazing>; for the best time to see each planet tonight, check <planets>planets</planets>.",
  },
} satisfies typeof zhTW;
