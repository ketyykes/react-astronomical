import type zhTW from "../zh-TW/mars";
import sky from "./sky";

const { aqr, ari, cap, cnc, gem, leo, lib, oph, psc, sco, sgr, tau, vir } = sky.constellations;

export default {
  meta: {
    title: "How far is Mars right now? Next opposition and launch windows",
    description:
      "How far Mars is from Earth right now, how long a signal takes, whether it is a good time to see it, the next five oppositions, the next launch windows to Mars, and why radiation and getting home are so hard.",
  },
  name: "Mars",
  title: "Going to Mars",
  constellations: {
    aqr,
    ari,
    cap,
    cnc,
    gem,
    leo,
    lib,
    oph,
    psc,
    sco,
    sgr,
    tau,
    vir,
    cet: "Cetus",
  },
  units: {
    distance: "{{millionKm}} million km",
    lightTime: "{{minutes}} min {{seconds}} s",
    arcsec: "{{arcsec}}″",
  },
  answer: {
    now: "Mars is about {{distance}} ({{millionMiles}} million miles) from Earth right now, and a radio signal takes {{lightTime}} to get there.",
    opposition:
      "The next Mars opposition is on {{date}} (UTC), when Earth passes between the Sun and Mars. Within a few days of that date, Mars is at its closest and brightest, about {{distance}} away.",
  },
  photo: {
    alt: "All of Mars: orange-red ground, a white ice cap at the north pole, and the long scar of Valles Marineris just below the middle",
    caption:
      "A mosaic of Viking orbiter images with the color contrast enhanced. This is the side with Valles Marineris; the white area is the north polar cap. Image: <usgs>USGS</usgs>",
  },
  disc: {
    facing:
      "The area around {{region}} is turned toward Earth right now, and {{percent}}% of the side we see is in sunlight.",
    regions: {
      syrtis: "Syrtis Major",
      arabia: "Arabia Terra",
      chryse: "Chryse Planitia",
      valles: "Valles Marineris",
      tharsis: "the three great volcanoes of Tharsis",
      olympus: "Olympus Mons",
      amazonis: "Amazonis Planitia",
      elysium: "Elysium Planitia",
      gale: "Gale Crater",
      isidis: "Isidis Planitia",
      tyrrhena: "Tyrrhena Terra",
      hellas: "Hellas Planitia",
      noachis: "Noachis Terra",
      sirenum: "Terra Sirenum",
      cimmeria: "Terra Cimmeria",
      utopia: "Utopia Planitia",
    },
  },
  live: {
    label: "3D Mars; use the arrow keys to turn it",
    labelNear: "3D Mars; use the arrow keys to look around this place",
    return: "Back to the whole planet",
    caption:
      "It starts with the side facing Earth right now, with north up, sunlight from the Sun's actual direction and relief shading exaggerated 3 times. Drag to turn it, or select a place below to fly there. The glow of the atmosphere is illustrative.",
    captionNear:
      "The terrain is drawn from measured heights, exaggerated 3 times, with sunlight at a low angle to bring it out. Drag to look around. The glow of the atmosphere is illustrative.",
  },
  places: {
    label: "Five places on Mars",
    olympus: {
      name: "Olympus Mons",
      fact: "The tallest volcano in the solar system. Its summit is 21 km above the average level of Mars, and it is about 600 km wide.",
    },
    valles: {
      name: "Valles Marineris",
      fact: "The largest canyon in the solar system, about 3,900 km long.",
    },
    gale: {
      name: "Gale Crater",
      fact: "An impact crater about 154 km across with Mount Sharp at its center. Curiosity landed here in 2012.",
    },
    hellas: {
      name: "Hellas Planitia",
      fact: "An impact basin about 2,300 km wide. It contains the lowest point on Mars, 8 km below the average level.",
    },
    northCap: {
      name: "North polar cap",
      fact: "About 1,000 km wide and mostly water ice. In winter, a layer of dry ice forms on top.",
    },
  },
  scale: {
    label:
      "Distances drawn to scale: Mars is {{distance}} from Earth now and will be about {{distanceAtOpposition}} away at opposition on {{date}}. The scale runs to 400 million km",
    signal: "One-way signal: {{lightTime}}",
    earth: "Earth",
    mars: "Mars now",
    opposition: "Opposition, {{date}}: about {{distanceAtOpposition}}",
    tick: "{{millionKm}}M",
  },
  now: {
    title: "When to see Mars",
    viewing: {
      rising:
        "Yes, now is a good time to see Mars. It outshines almost every star and will keep getting brighter until around its opposition on <date>{{date}}</date>.",
      peak: "Now is the time to see Mars. Opposition was only recently, so it is bright and easy to find, and it will stay that way for a few weeks.",
      fading:
        "Now is still a good time to see Mars, but don't wait too long. Opposition has passed, and although Mars still outshines almost every star, it is getting dimmer.",
      fair: "You can see Mars now, but this is not its best. It looks like an ordinary bright star and will be much brighter around its opposition on <date>{{date}}</date>.",
      brief:
        "This is not a good time to see Mars. It is close to the Sun and only visible for a short while just after dusk or before dawn, low in the sky. The next best time is around its opposition on <date>{{date}}</date>.",
      low: "You can't see Mars from {{city}} at the moment, because it stays too low after dark. The next best time is around its opposition on <date>{{date}}</date>.",
      hidden:
        "Now is not a good time to see Mars. It is too close to the Sun in the sky and gets lost in twilight. The next best time is around its opposition on <date>{{date}}</date>.",
    },
    magnitude: "Magnitude",
    magnitudeNote: "Lower is brighter. Sirius, the brightest star at night, is about −1.4",
    diameter: "Apparent diameter",
    diameterNote: "About 1/{{ratio}} of the full moon",
    constellation: "Constellation",
    tonight: {
      visible:
        "Tonight you can see Mars from {{city}} during this time: {{window}}. It is highest at {{time}}, {{position}}.",
      over: "Tonight's time for seeing Mars from {{city}} has passed ({{window}}). Try around the same time tomorrow night.",
    },
    opposition: {
      visible:
        "On the night of opposition, {{date}}, you can see it from {{city}} from {{window}}. It is highest at {{time}}, {{position}}.",
      hidden: "On the night of opposition, {{date}}, it stays too low to see from {{city}}.",
    },
    brighterThanSirius: "It will outshine Sirius, the brightest star in the night sky.",
    fainterThanSirius:
      "It will be only slightly fainter than Sirius, the brightest star in the night sky.",
    anyNight: "It also looks good for a month before and after, so any clear night will do.",
    direction: "about {{altitude}}° up in the {{direction}}",
    overhead: "almost overhead",
    links:
      "For other dates, see <planets>Planets</planets>. Clouds are not taken into account here.",
  },
  orbit: {
    title: "Watch Earth catch up with Mars",
    note: "Earth moves around the Sun faster than Mars and passes it on the inside about every 26 months. That is when the two are closest. They are farthest apart when they sit on opposite sides of the Sun. Dates are in UTC.",
    legend:
      "Seen from above the Sun's north pole, with planets moving counterclockwise. Orbits and distances are to scale; the Sun and planets are enlarged.",
    label: "Orbit map seen from the north on {{date}}, with Earth and Mars {{distance}} apart",
    sun: "Sun",
    arrival: "Arrival",
    distance: "Distance",
    signal: "One-way signal",
    sameDay: "This is the day",
    slider: "Date",
    value: "{{date}}, {{distance}} apart",
    play: "Play",
    pause: "Pause",
    shortcuts: { today: "Today", opposition: "Next opposition", window: "Next launch window" },
    transfer:
      "The dashed line is an ideal Hohmann transfer. It leaves Earth's orbit, goes halfway around the Sun and touches the orbit of Mars about {{days}} days later, just as Mars reaches the same point.",
  },
  oppositions: {
    title: "The next five Mars oppositions",
    note: "Mars reaches opposition about every 26 months and is then visible almost all night from most places. Dates are in UTC, and the dots show its relative apparent size.",
    why: "The distance changes each time because the orbit of Mars is much more elliptical than Earth's. The closer Mars is to the Sun at opposition, the closer it is to Earth. Of these five, {{month}} brings it especially close, about {{distance}} away.",
    date: "Date",
    distance: "Distance (million km)",
    distanceValue: "{{millionKm}}",
    magnitude: "Magnitude",
    diameter: "Diameter (arcsec)",
  },
  windows: {
    title: "When is the next good time to leave for Mars?",
    note: "Earth takes about 365 days to orbit the Sun and Mars about 687. Saving fuel means waiting until the two planets line up the right way. That chance, called a launch window, comes about every 26 months.",
    next: "The next good time to leave Earth for Mars is around {{departure}}. The flight takes about {{days}} days and arrives in {{arrival}}.",
    recent: "The last one was around {{departure}}, not long ago.",
    estimate:
      "These months are ideal estimates based on a Hohmann transfer, and real missions usually differ by a few weeks. In some years the gap grows to two or three months, because the tilt between the two planets' orbits is not included here. A Hohmann transfer is one of the most fuel-efficient routes: leave Earth's orbit, travel halfway around the Sun, and just touch the orbit of Mars.",
    table: "The next four launch windows",
    departure: "Leave Earth",
    arrival: "Reach Mars",
    flight: "Flight time",
    flightDays: "{{days}} days",
  },
  calculator: {
    title: "You on Mars",
    privacy: "Your weight and birthday are calculated in your browser and never sent anywhere.",
    noscript: "Turn on JavaScript to use the calculator.",
    weightLabel: "Your weight on Earth (kg)",
    weightError: "Enter a weight above 0 and no more than {{max}} kg",
    weight: "A scale on Mars would read",
    weightValue: "{{kg}} kg",
    birthdayLabel: "Birthday",
    birthdayError: "Enter a date from 1900 onward, no later than today",
    age: "Your age on Mars",
    ageValue: "{{years}} Martian years",
    nextBirthday: "Next Martian birthday: {{date}}",
    massNote:
      "A scale measures weight. Gravity on Mars is only about 38% of Earth's, so the reading drops, but your body has exactly as much mass as before.",
    jump: "If you can jump {{earth}} cm on Earth, you could jump about {{mars}} cm on Mars, roughly 2.6 times as high.",
    separator: ". ",
  },
  clock: {
    title: "Time on Mars",
    note: "A day on Mars lasts about 24 hours and 40 minutes, roughly 40 minutes longer than a day on Earth.",
    label: "Coordinated Mars Time (MTC)",
    spoken: "When the page loaded, Coordinated Mars Time was {{time}}.",
    explain:
      "MTC is the Martian counterpart of Universal Time, measured at the prime meridian of Mars. It splits a Mars day into 24 Martian hours, so each of its seconds is slightly longer than a second on Earth.",
  },
  faq: {
    title: "Common questions",
    moonSize: {
      question: "Will Mars look as big as the Moon?",
      answer:
        "No, not in any year. Even at its closest, Mars looks less than 1/70 as wide as the full Moon, and to the naked eye it is just a very bright red dot. The claim has gone around since 2003. <hoax>It was originally about Mars seen through a telescope looking as large as the Moon does to the naked eye</hoax>.",
    },
    telescope: {
      question: "Do you need a telescope to see Mars?",
      answer:
        "No. Around opposition you can see it with the naked eye as a very bright, reddish star. To make out dark and light areas on its surface you need a telescope, ideally within a few weeks of opposition, because <nasa>that is when Mars is closest and appears biggest and brightest</nasa>.",
    },
    visited: {
      question: "Has anyone been to Mars?",
      answer:
        "No one has been to Mars. Everything that has landed there so far has been <robots>a robot</robots>. When Artemis II carried people past the Moon in April 2026, they were <record>about 407,000 km from Earth</record>, less than 1% of the distance to Mars at its closest.",
    },
    duration: {
      question: "How long does it take to get to Mars?",
      answer:
        "Getting to Mars takes about 7 to 9 months one way. <perseverance>Perseverance</perseverance> launched on July 30, 2020, and landed on February 18, 2021, a trip of nearly 7 months. The most fuel-efficient route takes about 8 to 9 months. Going faster is possible, but it is <faster>less efficient</faster>: it takes more fuel and costs more.",
    },
    radiation: {
      question: "How much radiation would you get on a trip to Mars?",
      answer:
        "A round trip to Mars would expose you to an estimated 1 sievert of radiation. That figure is <rad>based on Curiosity's measurements</rad> and assumes 180 days there, 500 days on Mars and 180 days back, with each part adding about a third. One sievert is associated with <risk>a 5% increase</risk> in the risk of fatal cancer. The actual dose depends on solar activity and the spacecraft's shielding.",
    },
    return: {
      question: "Could you come straight back from Mars?",
      answer:
        "You usually could not come straight back from Mars, because you have to wait for the planets to line up again. The <wait>window for the trip home</wait> opens about a year after you land. With the flights there and back, the whole mission takes <total>roughly three years</total>.",
    },
  },
  sources: {
    title: "Sources",
    positions:
      "Distance, magnitude, apparent diameter, opposition dates and the orbit map are calculated by <engine>Astronomy Engine</engine> when you open the page.",
    surface:
      "The surface is the <viking>Viking map mosaic</viking>, heights are <mola>laser altimeter measurements</mola>, and names and sizes follow the <names>USGS gazetteer</names>. The canyon's length is from <valles>NASA</valles>, the width of Hellas from <hellas>ESA</hellas>, and the width of the polar cap from <cap>Arizona State University</cap>.",
    windows:
      "Launch windows are calculated from planet positions and the Hohmann transfer formula. For the 26-month cycle, see <nasa>NASA's Mars mission timeline</nasa>. For more precise departure dates from 2026 to 2045, see <handbook>NASA's Earth-to-Mars mission design handbook</handbook>.",
  },
} satisfies typeof zhTW;
