import type zhTW from "../zh-TW/planet-pages";

export default {
  meta: {
    mercury: {
      title: "Can you see Mercury tonight? When, where and how it looks",
      description:
        "Whether Mercury is up tonight in your city, when and where to look, its phase through a telescope, and the next greatest elongations: the easiest days of the year to find it.",
    },
    venus: {
      title: "Can you see Venus tonight? When, where and how it looks",
      description:
        "Whether Venus is up tonight in your city, when and where to look, its phase through a telescope, and when it will be the evening or morning star over the next few years.",
    },
    jupiter: {
      title: "Can you see Jupiter tonight? When, where and its four moons",
      description:
        "Whether Jupiter is up tonight in your city, when and where to look, which side its four big moons are on, what you need to see them, and its closest, brightest dates ahead.",
    },
    saturn: {
      title: "Can you see Saturn tonight? When, where and how open the rings are",
      description:
        "Whether Saturn is up tonight in your city, when and where to look, how open its rings are now, what telescope you need to see them, and the best dates in the years ahead.",
    },
    uranus: {
      title: "Can you see Uranus tonight? How to find it among the stars",
      description:
        "Whether Uranus is up tonight in your city, a finder chart with nearby stars, how to find it with binoculars, and its closest, brightest dates in the years ahead.",
    },
    neptune: {
      title: "Can you see Neptune tonight? How to find it among the stars",
      description:
        "Whether Neptune is up tonight in your city, a finder chart with nearby stars, what you need to see it, and its closest, brightest dates in the years ahead.",
    },
  },
  title: {
    tonight: "Can you see {{planet}} from {{city}} tonight?",
    other: "Can you see {{planet}} from {{city}} on {{date}}?",
  },
  verdict: {
    can: {
      nakedEye: "Yes",
      uranus: "Yes, with binoculars",
      neptune: "Yes, with binoculars or a telescope",
    },
    before: {
      clear: "{{can}}. It’s up {{window}}, and little cloud is forecast.",
      partly: "{{can}}. It’s up {{window}}, with the least cloud {{best}}.",
      mixed: "It’s up {{window}}, but whether you see it depends on the clouds.",
      cloudy: "It’s up {{window}}, but will probably be behind cloud.",
      unknown: "{{can}}. It’s up {{window}}. Clouds are not taken into account.",
    },
    now: {
      clear: "{{can}}. It’s up right now and there’s little cloud.",
      mixed: "It’s up right now, but whether you see it depends on the clouds.",
      cloudy: "It’s up right now, but it’s cloudy, so you probably won’t see it.",
      unknown: "It’s up right now. Clouds are not taken into account.",
    },
    later: {
      clear: "Not yet. It’s up {{window}}, and little cloud is forecast.",
      partly: "Not yet. It’s up {{window}}, with the least cloud {{best}}.",
      mixed: "Not yet. It’s up {{window}}, but whether you see it depends on the clouds.",
      cloudy: "Not yet. It’s up {{window}}, but will probably be behind cloud.",
      unknown: "Not yet. It’s up {{window}}. Clouds are not taken into account.",
    },
    over: "It’s over for this night. It was up {{window}}.",
    other: "{{can}}. It’s up {{window}}.",
    hidden: "No. {{reason}}",
  },
  detail: {
    now: "It’s {{position}} now. After {{end}} it will be too low or the sky too bright.",
    best: "It’s highest at {{time}}, {{position}}.",
    looks: "It’s magnitude {{magnitude}}, in {{constellation}}.",
    hints: {
      mercury:
        "It stays close to the horizon in a sky that is still a little bright, so find a clear view in that direction.",
      venus: "Apart from the Moon, nothing in the night sky is brighter.",
      jupiter: "It’s brighter than any star, so you don’t need any equipment.",
      saturn:
        "It looks like a bright, slightly yellow star that hardly twinkles. You don’t need equipment to see it, but you need a telescope to see the rings.",
      uranus: "You need at least binoculars and a star chart.",
      neptune:
        "You can’t see it with the naked eye. You need binoculars or a telescope, and a star chart.",
    },
    cloud: "The cloud forecast for that time is {{range}}.",
    clearLater: "The least cloud is forecast {{best}}.",
  },
  sky: "See the whole sky at that time",
  nextNight: "See the next night",
  figure: {
    titles: {
      mercury: "Mercury through a telescope",
      venus: "Venus through a telescope",
      jupiter: "Jupiter and its four big moons",
      saturn: "Saturn through a telescope",
      uranus: "Uranus among the stars",
      neptune: "Neptune among the stars",
    },
    next: "This is the next night you can see it.",
    time: "{{date}}, {{time}}, as seen from {{city}}, with the side toward the top of the sky up.",
    scale: {
      disc: "The full circle is {{arcsec}} arcseconds wide.",
      moons: "The full circle is {{times}} Jupiters wide.",
      saturn: "The planet and rings are to scale.",
      finder: "The full circle is about {{degrees}}° wide and shows stars to about magnitude 5.",
    },
    flipped: "The view in a telescope may be upside down or mirrored.",
    moonNames: { io: "Io", europa: "Europa", ganymede: "Ganymede", callisto: "Callisto" },
    moons: {
      horizontal: "From left to right: {{names}}.",
      vertical: "From top to bottom: {{names}}.",
      transit: "In front of Jupiter and hard to see: {{names}}.",
      hidden: "Hidden behind Jupiter: {{names}}.",
      eclipsed: "In Jupiter’s shadow and out of sight: {{names}}.",
    },
    rings: {
      edge: "The rings are almost edge-on to Earth, open only {{tilt}}°, and look like a thin line.",
      narrow: "The rings are open {{tilt}}° and look rather flat.",
      wide: "The rings are wide open at {{tilt}}°. The most they can open is about 27°.",
    },
    sides: {
      above: "up",
      aboveRight: "the upper right",
      right: "the right",
      belowRight: "the lower right",
      below: "down",
      belowLeft: "the lower left",
      left: "the left",
      aboveLeft: "the upper left",
    },
    phase: {
      crescent: "It’s {{percent}}% lit, a crescent, with the bright side facing {{side}}.",
      thin: "It’s {{percent}}% lit, a little thinner than a half Moon, with the bright side facing {{side}}.",
      half: "It’s {{percent}}% lit, like a half Moon, with the bright side facing {{side}}.",
      gibbous:
        "It’s {{percent}}% lit, a little rounder than a half Moon, with the bright side facing {{side}}.",
      nearlyFull: "It’s {{percent}}% lit, not quite round, with the bright side facing {{side}}.",
      full: "It’s {{percent}}% lit and looks almost round.",
    },
    finder: {
      near: "{{planet}} is in {{constellation}}. Find {{star}} (magnitude {{magnitude}}); {{planet}} is about {{degrees}}° {{side}}.",
      none: "{{planet}} is in {{constellation}}, with no bright, easy star nearby, so you need a more detailed chart.",
    },
    label:
      "Diagram: {{title}}, {{date}}, {{time}}, as seen from {{city}}. The text below describes it.",
    live: {
      label: "{{planet}} in 3D. Use the arrow keys to look around it",
      close: "Zoom in on Jupiter",
      moons: "Back to the four moons",
      reset: "Back to the view from Earth",
      hints: {
        mercury:
          "Drag to see the far side. Orientation, size and phase are calculated for this moment. The surface is as spacecraft saw it, far sharper than any telescope on Earth will show you.",
        venus:
          "Drag to see the far side. Size and phase are calculated for this moment. The cloud pattern is only an illustration: through a telescope Venus usually looks plain white.",
        jupiter:
          "Once zoomed in, drag to look around; the scale above no longer applies and the moons are hidden. The tilt is calculated for this moment. The rotation is sped up, and the position of the cloud bands and the Great Red Spot is only an illustration.",
        saturn:
          "Drag to look around. The angle of the rings, and the shadows the rings and planet cast on each other, are calculated for this moment. The rotation is sped up, and the cloud pattern is only an illustration.",
      },
    },
  },
  tools: {
    title: "What can you see with what?",
    names: { nakedEye: "Naked eye", binoculars: "Binoculars", telescope: "Telescope" },
    mercury: {
      nakedEye:
        "It looks like a star near the horizon, and only <guide>shortly after sunset or shortly before sunrise</guide>.",
      binoculars: "They help you find it while the sky is still a little bright.",
      telescope:
        "From <guide>about 3 inches (7.5 cm) of aperture</guide> you can make out phases like the Moon’s. The disc is tiny, and you can’t see craters.",
    },
    venus: {
      nakedEye:
        "<nasa>Only the Sun and Moon are brighter</nasa>, and you can see it before the sky is fully dark.",
      binoculars:
        "In the few weeks before it passes between Earth and the Sun, Venus is large and thin, and <nasa>binoculars</nasa> may show the crescent.",
      telescope:
        "You can see phases like the Moon’s. You can’t see the surface, because <clouds>thick clouds cover the whole planet</clouds>.",
    },
    jupiter: {
      nakedEye: "A very bright white point of light, easy to see even from a city.",
      binoculars:
        "<nasa>Ordinary binoculars</nasa> show the four big moons as small dots beside Jupiter. They move noticeably within a few hours.",
      telescope:
        "About 3 inches (7.5 cm) of aperture shows <baa>a slightly flattened disc crossed by two dark belts</baa>.",
    },
    saturn: {
      nakedEye:
        "It looks like a bright, slightly yellow star that hardly twinkles. You can’t see the rings.",
      binoculars:
        "<guide>You can tell the shape is unusual</guide>, but you can’t make out the rings.",
      telescope:
        "<size>At least 2 inches (5 cm) of aperture</size> shows the rings. <titan>With 4 inches (10 cm)</titan> you can also see Titan, the largest moon, even from a city.",
    },
    uranus: {
      nakedEye:
        "Barely visible, and only <guide>with no Moon or light pollution, when you know exactly where to look</guide>.",
      binoculars:
        "<guide>7×50 or 10×50 binoculars</guide> are enough, but it only looks like a faint star, so you need a chart to pick it out.",
      telescope:
        "You can see it’s a very small disc, less than 4 arcseconds across, about a tenth the size of Jupiter’s.",
    },
    neptune: {
      nakedEye:
        "Not visible. It’s <nasa>the only planet in the solar system you can’t see with the naked eye</nasa>.",
      binoculars:
        "At about magnitude 7.8 to 8, it <guide>can be found</guide> under a dark sky, but many stars around it are just as faint, so you need a more detailed chart to tell them apart.",
      telescope:
        "NASA says it <parade>absolutely requires a telescope</parade>. The disc is only a little over 2 arcseconds across and still looks almost like a point.",
    },
  },
  highlights: {
    opposition: {
      title: "When is it at its best?",
      note: "At opposition a planet is directly opposite the Sun, so it’s closest, brightest and up all night. A month or two either side is almost as good, so you don’t have to wait for that day. {{planet}} reaches opposition about every {{days}} days.",
    },
    elongation: {
      title: "When is it easiest to find?",
      note: {
        mercury:
          "At greatest elongation Mercury looks farthest from the Sun, and it’s easiest to find within a week or two of that date. Eastern elongations are in the evening, western ones in the morning.",
        venus:
          "At greatest elongation Venus looks farthest from the Sun. Venus is so bright that it’s easy to find for months either side, so you don’t have to wait for that day. Eastern elongations are in the evening, western ones in the morning.",
      },
    },
    local:
      "Altitude is the highest you’ll see it from {{city}}; it needs to reach 10° to count as visible. Select a date to see that night.",
    morning:
      "Morning dates are the morning itself; the link opens the night that began the evening before.",
    date: "Date",
    magnitude: "Magnitude",
    diameter: "Apparent size",
    ringTilt: "Rings open",
    altitude: "Highest altitude",
    session: "Time of day",
    separation: "From the Sun",
    sessions: { east: "Evening", west: "Morning" },
    degrees: "{{value}}°",
    arcsec: "{{value}}″",
    hidden: "Not visible",
  },
  facts: {
    title: { now: "How far away is it now?", other: "How far away is it that night?" },
    distance: "Distance",
    distanceValue: "{{millionKm}} million km",
    light: "Its light takes",
    lightMinutes: "{{minutes}} minutes",
    lightHours: "{{hours}} h {{minutes}} min",
    diameter: "Apparent size",
    diameterValue: "{{arcsec}} arcseconds",
    diameterNote: "1/{{ratio}} of a full Moon",
    size: "Actual diameter",
    sizeValue: "{{ratio}} × Earth",
    day: "One rotation",
    year: "One orbit of the Sun",
    days: {
      mercury: "59 days",
      venus: "243 days",
      jupiter: "9.9 hours",
      saturn: "10.7 hours",
      uranus: "About 17 hours",
      neptune: "About 16 hours",
    },
    years: {
      mercury: "88 days",
      venus: "225 days",
      jupiter: "About 12 years",
      saturn: "About 29 years",
      uranus: "About 84 years",
      neptune: "About 165 years",
    },
  },
  faq: {
    title: "Common questions",
    mercury: {
      hard: {
        question: "Why have so few people seen Mercury?",
        answer:
          "Because it’s the planet closest to the Sun. Seen from Earth, Mercury is never more than about 18° to 28° from the Sun, so it sets soon after dusk or rises just before daylight. You have the best chance around greatest elongation, with a clear view to the west or east.",
      },
      hot: {
        question: "Is Mercury the hottest planet?",
        answer:
          "No, Venus is. Mercury <nasa>can reach 430°C (800°F) by day and drop to −180°C (−290°F) at night</nasa>, because it has no atmosphere to hold the heat. Venus has a thick one, and <venus>its surface is about 467°C (872°F)</venus>.",
      },
    },
    venus: {
      bright: {
        question: "Why is Venus so bright?",
        answer:
          "Because <clouds>its thick clouds reflect about 70% of the sunlight that reaches them, and it’s close to Earth</clouds>. Venus is often brighter as a crescent, because it’s then nearer to Earth and looks larger.",
      },
      star: {
        question: "Are the morning star and the evening star the same thing?",
        answer:
          "Yes, both are Venus. Its orbit is inside Earth’s, so we never see it more than about 47° from the Sun. That means it’s only up for a few hours after sunset or before sunrise, never at midnight. <nasa>Ancient people thought the two were different objects</nasa>.",
      },
    },
    jupiter: {
      redSpot: {
        question: "Can you see the Great Red Spot?",
        answer:
          "You need a telescope. A British Astronomical Association observer has seen it with <baa>a 4-inch (10 cm) telescope</baa>, and a larger one shows it better. Jupiter <nasa>turns once in under 10 hours</nasa>, so the spot is on the far side half the time. If you can’t see it, try again a few hours later or the next night.",
      },
      moons: {
        question: "How many moons does Jupiter have?",
        answer:
          "More than 100 are confirmed and the number keeps growing; see <moons>NASA’s Jupiter moons page</moons> for the latest count. The ones you can see with binoculars are the four largest, <nasa>which Galileo discovered with a telescope in 1610</nasa>, so they’re called the Galilean moons. One of them, Ganymede, is bigger than Mercury.",
      },
    },
    saturn: {
      rings: {
        question: "Will Saturn’s rings disappear?",
        answer:
          "The rings aren’t going away, but they’re thin and almost vanish from view when they’re exactly edge-on to Earth. <nasa>That last happened in March 2025 and will happen again in 2038 and 2039</nasa>. In between they open wider, to their widest around 2032, then slowly close.",
      },
      moons: {
        question: "How many moons does Saturn have?",
        answer:
          "More than 200 are confirmed, the most of any planet in the solar system, and the number keeps growing; see <moons>NASA’s Saturn moons page</moons> for the latest count. The largest, Titan, is bigger than Mercury.",
      },
    },
    uranus: {
      tilt: {
        question: "Why does Uranus spin on its side?",
        answer:
          "Its axis is tilted 97.77°, so it orbits the Sun almost lying down. <nasa>An Earth-sized object may have knocked it over long ago</nasa>, but that isn’t settled.",
      },
      discovery: {
        question: "How was Uranus discovered?",
        answer:
          "It was <nasa>the first planet found with a telescope</nasa>, by William Herschel in 1781, who at first took it for a comet or a star. It’s much fainter than Saturn and moves slowly, so it wasn’t recognized in ancient times like the other planets.",
      },
    },
    neptune: {
      discovery: {
        question: "How was Neptune discovered?",
        answer:
          "It was calculated first, then found. Uranus wasn’t moving as predicted, so the French mathematician Urbain Le Verrier worked out that there must be another planet beyond it. In 1846, <nasa>Johann Galle at the Berlin Observatory found it on his first night of searching</nasa>.",
      },
    },
  },
  sources: {
    title: "Sources and limits",
    engine:
      "Position, brightness, apparent size, phase, ring angle and the positions of Jupiter’s moons are calculated with <engine>Astronomy Engine</engine> and checked against <horizons>JPL Horizons</horizons>.",
    nasa: "Sizes, rotation periods and orbital periods are from <nasa>NASA</nasa>.",
    rules:
      "“Visible” means the sky is dark enough and the planet is at least 10° up for at least 5 minutes, the same rule as on the <planets>Planets</planets> page. Light pollution, terrain and buildings are not taken into account.",
    weather:
      "Cloud cover is from the <met>Norwegian Meteorological Institute (MET Norway)</met> forecast, licensed under <license>CC BY 4.0</license>. Forecasts can be wrong.",
    textures:
      "The planet surfaces in the 3D view are from <textures>Solar System Scope</textures> (<license>CC BY 4.0</license>, based on NASA imagery, scaled down for this site).",
    moons:
      "Times when a moon enters the shadow or crosses the edge of Jupiter can be off by a few minutes.",
    finder:
      "The stars are from the <hyg>HYG catalogue</hyg>, licensed under <license>CC BY-SA 4.0</license>, and the lines from <celestial>d3-celestial</celestial>. The chart only goes to about magnitude 5; you’ll see more stars through binoculars or a telescope.",
  },
} satisfies typeof zhTW;
