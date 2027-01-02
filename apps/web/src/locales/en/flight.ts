import type zhTW from "../zh-TW/flight";

export default {
  label: "3D view of the probes leaving the solar system; drag or use the arrow keys to turn it",
  views: { far: "From afar", beside: "Beside it" },
  facts:
    "{{distance}} ({{au}}) from the Sun. Light takes {{lightTime}} to cover that. It is moving at {{speed}} km/s.",
  events: {
    launch: "It left Earth on September 5, 1977.",
    jupiter: "It passed Jupiter on March 5, 1979, and Jupiter's gravity sped it up.",
    saturn: "It passed Saturn on November 12, 1980, and turned up out of the planets' plane.",
    portrait: "On February 14, 1990, it looked back and took the Pale Blue Dot photo of Earth.",
    interstellar: "On August 25, 2012, it crossed the heliopause into interstellar space.",
    lightDay: "On November 18, 2026, it was one light-day from Earth.",
  },
  play: "Play",
  pause: "Pause",
  stops: {
    jupiter: "Jupiter",
    saturn: "Saturn",
    portrait: "Blue Dot",
    interstellar: "Interstellar",
    now: "Now",
  },
  slider: "Time",
  names: { sun: "Sun", earth: "Earth", jupiter: "Jupiter", saturn: "Saturn", neptune: "Neptune" },
} satisfies typeof zhTW;
