import type zhTW from "../zh-TW/solar-system";
import planetNames from "./planet-names";

export default {
  meta: {
    title: "Solar system map: where the planets are now and how far away",
    description:
      "See where all eight planets are in the solar system right now, which one is closest to Earth and which is farthest, how many kilometers away they are and how long their light takes. Press play, or pick any day from 1900 to 2100.",
  },
  name: "Solar system map",
  title: "The solar system from above",
  names: { ...planetNames, earth: "Earth" },
  units: {
    distance: "{{millionKm}} million km",
    distanceLarge: "{{billionKm}} billion km",
    minutes: "{{minutes}} min {{seconds}} s",
    hours: "{{hours}} h {{minutes}} min",
  },
  answer:
    "On {{date}}, the planet closest to Earth is {{nearest}}, about {{nearestDistance}} away. The farthest is {{farthest}}, about {{farthestDistance}} away.",
  map: {
    label:
      "Solar system map showing where the eight planets are around the Sun on {{date}}. The table below lists their distances from Earth.",
    directions: "Directions as seen from the Sun: {{planets}}.",
    direction: "{{planet}} in {{constellation}}",
    caption:
      "The Sun is at the center. Seen from above its north pole, the planets move counterclockwise. The Sun and planets are not drawn to scale. The line from Earth leads to the planet closest to it.",
    ring: "The outer ring shows the <constellations>constellations</constellations> along the ecliptic. Look from the Sun past Earth to find the ones that are up at midnight.",
    scale: "Distance scale",
    scales: { compressed: "Compressed", true: "True distance" },
    notes: {
      compressed:
        "Distances are not to scale: the outer planets are pulled inward. Their order and their directions from the Sun are unchanged.",
      true: "Orbits are drawn at their true distances, so the four inner planets crowd the center. The solar system is mostly empty: at this scale, even the Sun would be less than one pixel wide.",
    },
  },
  orrery: {
    label: "3D solar system. Use the arrow keys to look around",
    focus: "Look closer",
    all: "Overview",
    fromEarth: "{{distance}} from Earth. Its light takes {{time}} to reach us",
    fromSun: "{{distance}} from the Sun. Sunlight takes {{time}} to get here",
    hint: "You are looking from above at an angle, which is why the orbits look flat. Drag the picture or use the arrow keys to look around, and tap a planet to get closer. The close-ups are simulated views, not what you would see from Earth. Positions, tilts and the sunlit sides are calculated for the date. Sizes are enlarged, and the speed of rotation, the orbit colors and the Sun's glow are illustrative.",
  },
  controls: {
    label: "Choose a date",
    slider: "Date",
    play: "Play",
    pause: "Pause",
    previous: "Previous day",
    next: "Next day",
    today: "Today",
    date: "Go to a date (1900 to 2100)",
    submit: "Go",
  },
  table: {
    title: "How far are the planets from Earth?",
    note: "Calculated for noon UTC on the day shown on the map. Light time is how long light takes to travel from the planet to Earth, so you see the planet as it was that long ago.",
    planet: "Planet",
    earthDistance: "From Earth",
    lightTime: "Light time",
    sunDistance: "From the Sun",
    unit: "(million km)",
    distanceValue: "{{millionKm}}",
  },
  asteroids: "See which asteroids are coming close to Earth",
  exoplanets: "See every known exoplanet",
  faq: {
    title: "Common questions",
    align: {
      question: "Do the planets ever line up?",
      answer:
        "No, at least not at any time between 1900 and 2100. By our calculation, the closest they come is <closest>March 10, 1982</closest>, and even then the eight planets are spread over about 96 degrees as seen from the Sun. A “planet parade” in the news usually means that several planets are in the sky at the same time. The planets orbit in nearly the same plane, so from Earth <line>they always appear along a line</line>.",
    },
    nearest: {
      question: "Which planet is closest to Earth?",
      answer:
        "It changes from day to day, but on average it is Mercury. Venus can come closest, <venus>to about 38 million km</venus>, but it is much farther away than Mercury when it is on the other side of the Sun. <average>Averaged over time, Mercury is the closest planet to Earth</average>. We checked every day from 1900 to 2100: Mercury is the closest on about 46% of days, Venus on 36% and Mars on 17%.",
    },
    hidden: {
      question: "Why can't I see some planets at the moment?",
      answer:
        "Usually because the planet is too close to the Sun in our sky and is lost in its glare. Draw a line on the map from Earth to the planet: if it points almost straight at the Sun, you can't see the planet for now. Mars goes behind the Sun <mars>about every two years</mars>. Mercury, the closest to the Sun, is visible for only <mercury>a few days to a couple of weeks at a time</mercury>. Neptune is simply too faint and <neptune>always needs a telescope</neptune>. To find out which ones are up tonight, see <planets>tonight's planets</planets>.",
    },
  },
  sources: {
    title: "Sources and limits",
    positions:
      "Planet positions are calculated from the <jpl>approximate orbital elements published by NASA's Jet Propulsion Laboratory (JPL)</jpl>. From 1900 to 2100, directions are within 0.5 degrees and distances within 1%.",
    surfaces:
      "The surfaces of the Sun and planets are from <textures>Solar System Scope</textures> (<license>CC BY 4.0</license>, based on NASA imagery, scaled down for this site). Mars is from the <mars>US Geological Survey's Viking mosaic</mars>. Neptune is toned down to follow a <neptune>reanalysis of Voyager 2 images</neptune>: it is really about as blue as Uranus. The tilts come from the <poles>International Astronomical Union's report</poles>, and the Milky Way behind them from <milkyWay>NASA's star map</milkyWay>.",
    distances:
      "Distances are straight lines between the two planets at the same moment and do not allow for the time light spends on the way. If you need more precise positions, for example to find a planet with a telescope, use an ephemeris.",
  },
} satisfies typeof zhTW;
