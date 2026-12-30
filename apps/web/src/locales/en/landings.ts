import type zhTW from "../zh-TW/landings";

export default {
  explorer: "Landing sites",
  bodies: { moon: "the Moon", mars: "Mars" },
  agencies: {
    ussr: "Soviet Union",
    nasa: "NASA (US)",
    cnsa: "CNSA (China)",
    isro: "ISRO (India)",
    jaxa: "JAXA (Japan)",
    "intuitive-machines": "Intuitive Machines (US)",
    firefly: "Firefly Aerospace (US)",
    beagle: "UK and ESA",
  },
  outcomes: {
    completed: "Completed",
    active: "Still working",
    tipped: "Tipped over",
    silent: "Went silent",
  },
  crewed: "Crewed",
  crewedCompleted: "Crewed, completed",
  uncrewed: "Robotic",
  ended: "Ended",
  coordinates: {
    north: "{{degrees}}° N",
    south: "{{degrees}}° S",
    east: "{{degrees}}° E",
    west: "{{degrees}}° W",
    both: "{{latitude}}, {{longitude}}",
  },
  details: {
    date: "Landed",
    agency: "Country or agency",
    place: "Site",
    outcome: "Outcome (as of {{date}})",
    sunlight: "Sunlight",
    day: "Daytime there now",
    night: "Night there now",
    statusSource: "Status source",
    coordinatesSource: "Coordinates source",
  },
  globe: {
    label: "A globe of {{body}} you can turn",
    markers: "Landing sites on the globe",
    caption: "It is day on the bright side and night on the dark side right now.",
    hint: "Drag or use the arrow keys to turn it, and select a marker to see that mission.",
    unsupported:
      "Your browser cannot show the turning globe, so here is a flat map instead. You can still select the markers.",
  },
  map: {
    alt: "Flat map of {{body}} showing every landing site and where it is day and night now",
    markers: "Landing sites on the map",
  },
  list: {
    note: "Missions and outcomes as of {{date}}; later landings are not included yet. In order of landing date (UTC). Select a mission to turn the globe to it.",
    date: "Date",
    mission: "Mission",
    place: "Site",
    outcome: "Outcome",
  },
} satisfies typeof zhTW;
