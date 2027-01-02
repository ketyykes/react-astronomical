import type zhTW from "../zh-TW/probes";
import sky from "./sky";

const { aql, oph, sgr, tau } = sky.constellations;

export default {
  meta: {
    title: "Where is Voyager 1 now? Live distances of five deep space probes",
    description:
      "How far Voyager 1, Voyager 2, Pioneer 10, Pioneer 11 and New Horizons are from Earth and the Sun right now, how long a signal takes to reach them, and how fast and in which direction they are flying.",
  },
  name: "Deep space probes",
  title: "Where the deep space probes are now",
  probes: {
    "voyager-1": "Voyager 1",
    "voyager-2": "Voyager 2",
    "pioneer-10": "Pioneer 10",
    "pioneer-11": "Pioneer 11",
    "new-horizons": "New Horizons",
  },
  constellations: { aql, oph, sgr, tau, pav: "Pavo", sct: "Scutum" },
  units: {
    distance: "{{billionKm}} billion km",
    au: "{{au}} AU",
    lightTime: "{{hours}} h {{minutes}} min",
    minutes: "{{minutes}} min",
    speed: "{{speed}} km/s",
  },
  answer: {
    farthest:
      "The farthest human-made object from Earth is Voyager 1. Right now it is about {{distance}} away ({{billionMiles}} billion miles, or {{au}}), and a radio signal takes {{lightTime}} to get there.",
    beyondLightDay:
      "A light-day is how far light travels in a day, about 25.9 billion km. On <nasa>November 18, 2026</nasa>, Voyager 1 became the first human-made object to get that far from Earth, and right now it is more than one light-day away.",
    landings:
      "Spacecraft that landed on the Moon and Mars are listed in <moon>Moon landing sites</moon> and <mars>Mars landing sites</mars>. For milestones of other missions, see <history>This day in space history</history>.",
  },
  odometer: {
    title: "How far Voyager 1 is from the Sun",
    spoken: "About {{distance}}",
    rate: "km, and {{rate}} km more every second",
  },
  flight: {
    title: "How far Voyager 1 has flown",
    answer:
      "Voyager 1 left Earth in 1977. Jupiter and then Saturn sped it up, and Saturn turned it out of the plane of the planets. From where it is now, the Sun is just a very bright point with all the planets close by.",
    still:
      "The picture looks back at the Sun from beside Voyager 1 on February 14, 1990. That day it took the Pale Blue Dot photo, in which Earth is a tiny speck of light.",
    note: "The probes' paths come from <horizons>JPL's orbit data</horizons>, the planets are where they were at the time, and distances are to scale. Planets and probes are drawn as points of light, not at their real size, and during the Jupiter and Saturn flybys the direction of the planet is approximate. The blue bubble marks roughly where the heliopause is; the real one is not a perfect sphere, and a probe that appears inside it may actually be in front of it or behind it. Playback speeds up farther from the Sun. Voyager 1 is a simplified model, its shaded side and the Milky Way are brightened, and the Sun's rays are a lens effect.",
  },
  map: {
    title: "Where the five probes are heading",
    note: "The view is from above the ecliptic, the plane of Earth's orbit, looking down from the north. The Sun is in the center, the March equinox direction is to the right, and angles (ecliptic longitude) increase counterclockwise. Some probes are flying above the plane and some below it. The map shows only their direction; distance from the center is the true distance, not shortened by the tilt. One AU is the average distance from Earth to the Sun, about 150 million km.",
    label:
      "Map centered on the Sun showing the direction and distance of the five probes, with values in the table below",
    legend: "Open dots are probes that have gone silent. The heliopause is only roughly placed.",
    sun: "Sun",
    equinox: "March equinox",
    neptune: "Neptune's orbit",
    heliopause: "Heliopause",
    aboutAu: "about {{au}} AU",
    table: "Distance from the Sun and direction of the five probes",
    probe: "Probe",
    sunDistance: "From the Sun (AU)",
    longitude: "Ecliptic longitude",
    latitude: "Angle to the ecliptic",
    north: "{{degrees}}° above",
    south: "{{degrees}}° below",
  },
  list: {
    title: "Distance from Earth, speed and direction",
    note: "Distance from Earth updates every second. Earth moves around the Sun faster than the probes are leaving, so for a few months each year it catches up and the distance shrinks. Speeds are relative to the Sun, and constellations are as seen from Earth.",
    earthDistance: "Distance from Earth",
    receding: "{{au}}, growing by {{rate}} km/s",
    approaching: "{{au}}, shrinking by {{rate}} km/s",
    kilometers: "km",
    lightTime: "One-way signal",
    speed: "Speed",
    constellation: "Constellation",
    launch: "Launched (UTC)",
    years: "{{years}} years in flight",
    silent: "Silent",
    current: "For the current mission status, see <nasa>NASA</nasa>.",
    lastContact: {
      "pioneer-10": "Its <nasa>last signal</nasa> arrived on January 23, 2003.",
      "pioneer-11":
        "<nasa>Last contact</nasa> was on September 30, 1995. The last engineering data arrived on November 24 that year.",
    },
  },
  message: {
    title: "If you said hi now, when would you hear back?",
    note: "Based on the current distance, and assuming the probe answers right away. Actually reaching it takes the giant antennas of NASA's Deep Space Network.",
    send: "Now",
    sendDetail: "You say hi to Voyager 1 from Earth.",
    arrive: "{{lightTime}} later",
    arriveDetail:
      "Your signal reaches Voyager 1 at the speed of light. Meanwhile, the probe has moved another {{millionKm}} million km from the Sun.",
    reply: "{{lightTime}} later",
    replyDetail: "The earliest you could hear back.",
  },
  faq: {
    title: "Common questions",
    leaving: {
      question: "Has Voyager 1 left the solar system?",
      answer:
        "Voyager 1 has not left the solar system, but it has entered interstellar space. On August 25, 2012, it crossed the heliopause, the edge of the region shaped by the solar wind, and became the first human-made object in interstellar space. The Sun's gravity reaches much farther, out to the Oort Cloud. <nasa>NASA estimates</nasa> that Voyager 1 will need about 300 years to reach the cloud's inner edge and possibly 30,000 years to fly beyond it.",
    },
    contact: {
      question: "How do we talk to a probe that far away?",
      answer:
        "We talk to a probe that far away through NASA's <nasa>Deep Space Network</nasa>. It has sites in California, Spain and Australia, about 120 degrees of longitude apart, so as Earth turns, one of them faces most spacecraft at any given time. Each site has a 70-meter antenna built to pick up extremely faint signals.",
    },
    destination: {
      question: "Where is Voyager 1 going?",
      answer:
        "Voyager 1 is heading toward the constellation Ophiuchus, and in about 38,000 years it will pass a star called AC+79 3888. <nasa>According to NASA</nasa>, the closest approach comes in the year 40,272, when the two will still be about 1.7 light-years apart.",
    },
  },
  sources: {
    title: "Data sources",
    data: "Probe positions and speeds come from <nasa>NASA JPL Horizons</nasa>. The values on this page are interpolated between its data for the start of 2027 and the start of 2032, and assume straight-line motion at constant speed outside those dates.",
    updating:
      "The ticking numbers start from the distance when you opened the page and add the rate of change at that moment. They are not live signals from the probes.",
  },
} satisfies typeof zhTW;
