import type zhTW from "../zh-TW/mars";
import sky from "./sky";

const { aqr, ari, cap, cnc, gem, leo, lib, oph, psc, sco, sgr, tau, vir } = sky.constellations;

export default {
  meta: {
    title: "How far is Mars right now? Next opposition and launch windows",
    description:
      "How far Mars is from Earth right now, how long a signal takes, whether it is a good time to see it, the next five oppositions, the next launch windows to Mars, and why radiation, landing and getting home are so hard.",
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
    alt: "The whole of Mars: orange ground, a white cap at the north pole, and the long gash of Valles Marineris below the middle",
    caption:
      "A mosaic of Viking images with enhanced color contrast. The white area is the north polar cap, and the long scar below is Valles Marineris. Image: <source>NASA/JPL/USGS</source>",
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
    magnitudeNote: "Lower is brighter. Sirius, the brightest star at night, is about −1.5",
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
  missions: {
    title: "What is at Mars now?",
    note: "Checked on December 30, 2026.",
    enroute: {
      title: "On the way",
      text: "Japan's <mmx>Martian Moons eXploration (MMX) launched on October 20, 2026</mmx>. It <mmxPlan>arrives in August 2027</mmxPlan> to collect samples from the moon Phobos and <mmxReturn>return them to Earth in 2031</mmxReturn>. NASA's two <escapade>ESCAPADE spacecraft enter Mars orbit on September 7 and 9, 2027</escapade>, to study how the solar wind strips away the atmosphere.",
    },
    surface: {
      title: "On the ground",
      text: "Two NASA rovers. <curiosity>On December 23, 2026, Curiosity became the longest-operating mission on the surface of Mars</curiosity>, and <perseverance>Perseverance went back to science in December after a radio fault</perseverance>. Their pictures are published as they arrive: see the latest from <curiosityPhotos>Curiosity</curiosityPhotos> and <perseverancePhotos>Perseverance</perseverancePhotos> on NASA's website.",
    },
    orbit: {
      title: "In orbit",
      text: "NASA's <mro>Mars Reconnaissance Orbiter</mro>, Europe's <express>Mars Express</express> and <tgo>Trace Gas Orbiter</tgo>, and the UAE's <hope>Hope</hope>. We found no recent official news of China's Tianwen-1; amateur radio stations <tianwen>picked up what looked like a safe mode signal in August 2026, followed by normal telemetry</tianwen>.",
    },
    ended: {
      title: "Ended in 2026",
      text: "NASA's <odyssey>Mars Odyssey ended on December 7</odyssey> after 25 years of work. <maven>MAVEN went silent in December 2025 and was declared over in June 2026</maven>.",
    },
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
        "No one has been to Mars. Everything that has landed there so far has been <robots>a robot</robots>. The farthest people have ever been from Earth is <record>about 407,000 km</record>, when Artemis II flew past the Moon in April 2026. That is less than 1% of the distance to Mars at its closest. NASA aims to send astronauts to Mars <plan>as early as the 2030s</plan>.",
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
    landing: {
      question: "Why is landing on Mars so hard?",
      answer:
        "Landing on Mars is hard because its atmosphere is thick enough to burn up a spacecraft but <thin>too thin for parachutes alone</thin> to slow it down. It is only about <density>1% as dense as Earth's</density>. Curiosity had just <minutes>seven minutes</minutes> to go from about 21,000 km/h to a standstill, with a computer doing all the work, which is why people talk about “seven minutes of terror.” The heaviest landers so far weighed about 1 metric ton. <heavy>Crewed missions need more than 20</heavy>, which calls for new ways to land.",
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
    windows:
      "Launch windows are calculated from planet positions and the Hohmann transfer formula. For the 26-month cycle, see <nasa>NASA's Mars mission timeline</nasa>. For more precise departure dates from 2026 to 2045, see <handbook>NASA's Earth-to-Mars mission design handbook</handbook>.",
  },
} satisfies typeof zhTW;
