import type zhTW from "../zh-TW/planets";
import planetNames from "./planet-names";
import sky from "./sky";

const { aqr, ari, cap, cnc, gem, leo, lib, oph, ori, peg, psc, sco, sgr, tau, vir } =
  sky.constellations;

export default {
  meta: {
    title: "Which planets can you see tonight? Times and directions by city",
    description:
      "Which planets you can see from your city tonight, when and where to look, whether you need a telescope, a year of oppositions, elongations and conjunctions, and when the next planetary alignment is. Look up any night from 1900 to 2100 in your city.",
  },
  name: "Planets",
  title: {
    tonight: "Which planets can you see from {{city}} tonight?",
    other: "Which planets can you see from {{city}} <wbr/>on {{date}}?",
  },
  controls: {
    label: "Choose a date",
    date: "Night of",
    previous: "Previous day",
    next: "Next day",
    current: "Tonight",
    submit: "Show",
  },
  names: planetNames,
  constellations: {
    aqr,
    ari,
    cap,
    cnc,
    gem,
    leo,
    lib,
    oph,
    ori,
    peg,
    psc,
    sco,
    sgr,
    tau,
    vir,
    cet: "Cetus",
    crt: "Crater",
    crv: "Corvus",
    hya: "Hydra",
    sct: "Scutum",
    sex: "Sextans",
  },
  position: {
    direction: "in the {{direction}}, about {{altitude}}° up",
    overhead: "almost overhead, about {{altitude}}° up",
  },
  lineup: {
    title: "Through the same telescope",
    answer:
      "On {{date}}, the planet that looks largest from Earth is {{largest}}, {{largestSize}} across. The smallest is {{smallest}}, only {{smallestSize}}. The full Moon is about {{ratio}} times as wide as {{largest}}, which is why it takes a telescope to see that planets are round.",
    size: "{{value}}″",
    still:
      "All seven planets and the Moon's edge are drawn at the same scale, as they look from Earth.",
    start: "Back to that day",
    peak: "{{planet}} at its largest",
    play: "Play",
    pause: "Pause",
    slider: "Date over the next year",
    note: "Sizes, phases and the tilt of Saturn's rings are calculated for each day, with celestial north up. The planets are really spread across the sky; they are lined up here to compare them, and their brightness is evened out. The speed of rotation and the side facing us are illustrative. Below them is the Moon's southern edge, shown with south up, from NASA's Lunar Reconnaissance Orbiter (LRO). One arcsecond (″) is 1/3600 of a degree.",
  },
  answer: {
    visible_one:
      "On the night of {{date}}, {{count}} naked-eye planet is up over {{city}}: {{groups}}.",
    visible_other:
      "On the night of {{date}}, {{count}} naked-eye planets are up over {{city}}: {{groups}}.",
    none: "On the night of {{date}}, you can't see any planets from {{city}} with the naked eye. The list below explains why.",
    groups: {
      evening: "{{planets}} in the evening",
      allNight: "{{planets}} all night",
      midnight: "{{planets}} in the middle of the night",
      lateNight: "{{planets}} from before midnight until dawn",
      morning: "{{planets}} in the early morning",
    },
    since: "{{planet}} (from {{start}})",
    during: "{{planet}} ({{start}} to {{end}})",
  },
  sky: "See this night's star chart and drag the time",
  map: "See where the planets are in the solar system now",
  exoplanets: "See every known exoplanet",
  timeline: {
    title: "From sunset to sunrise",
    note: "Times are local to {{city}}.",
    sky: "The Sun sets at {{sunset}} on {{sunsetDate}}, the sky is fully dark from {{duskEnd}} to {{dawnStart}}, and the Sun rises at {{sunrise}} on {{sunriseDate}}.",
    skyWithoutDarkness:
      "The Sun sets at {{sunset}} on {{sunsetDate}} and rises at {{sunrise}} on {{sunriseDate}}. The sky never gets fully dark in between.",
    label:
      "Timeline of the planets from {{city}}, from sunset to sunrise, showing when each of these is up: {{planets}}. The list below gives the exact times.",
    sunset: "Sunset {{time}}",
    sunrise: "Sunrise {{time}}",
    now: "Now {{time}}",
    legend: {
      nakedEye: "Visible to the naked eye",
      binoculars: "Needs binoculars or a telescope",
      best: "Highest",
      bright: "Still light",
      twilight: "Twilight",
      dark: "Fully dark",
    },
    hidden: "Not visible this night: {{planets}}. The list below explains why.",
  },
  list: {
    title: "How to find each planet",
    note: "Times are local to {{city}}. “Up” means at least 10° above the horizon, for 5 minutes or more, while the sky is dark enough; a fist held at arm's length covers about 10°. “Evening” means the planet is mostly up in the first half of the night, “early morning” in the second half, or “before midnight to dawn” if it is already high enough before midnight, “middle of the night” that it only climbs high enough around midnight, and “all night” that it is up for at least 80% of the dark hours.",
    cloudNote:
      "Cloud shows the lowest and highest forecast while the planet is up, counting only what is left of the night.",
    telescope:
      "None of the five naked-eye planets needs a telescope. A small one adds Saturn's rings, Jupiter's four largest moons, and the phases of Venus, which look like those of the Moon.",
    periods: {
      evening: "Evening",
      allNight: "All night",
      midnight: "Middle of the night",
      lateNight: "before midnight to dawn",
      morning: "Early morning",
    },
    hidden: "Not visible this night",
    now: "Now {{position}}",
    when: "Up from <start>{{start}}</start> to <end>{{end}}</end>, highest at <best>{{best}}</best>, {{position}}.",
    reasons: {
      nearSun: "Too close to the Sun and lost in its glare.",
      noDarkness:
        "The sky never gets fully dark at this time of year, so a planet this faint is lost.",
      belowHorizon: "Below the horizon while the sky is dark enough.",
      tooLow: "Less than 10° above the horizon while the sky is dark enough.",
      tooBrief:
        "At least 10° above the horizon for less than 5 minutes while the sky is dark enough.",
    },
    next: {
      beforeMidnight: "Next visible from <night>{{date}}</night>, before midnight.",
      afterMidnight: "Next visible from <night>{{date}}</night>, after midnight.",
    },
    magnitude: "Magnitude",
    magnitudeValue: "{{magnitude}}",
    constellation: "Constellation",
    equipment: "Use",
    cloud: "Cloud",
    equipments: { nakedEye: "naked eye", binoculars: "binoculars or a telescope" },
  },
  seasons: {
    title: "When can you see each planet?",
    note: "Calculated for {{city}} over the next year, up to {{end}}, by the same rule as the list above: at least 10° up for 5 minutes or more in a dark enough sky, not allowing for weather. Mercury and Venus are only up within a few hours of dusk or dawn. Dates after midnight are for that morning, and their links open the night that began the evening before.",
    label:
      "Planet timeline for {{city}} over the next year. The horizontal axis is the months; bars show when each of the five naked-eye planets can be seen before and after midnight. The exact dates are listed below.",
    sessions: { beforeMidnight: "Before midnight", afterMidnight: "After midnight" },
    legend: {
      beforeMidnight: "Upper: visible before midnight",
      afterMidnight: "Lower: visible after midnight",
    },
    whole: "all year",
    until: "until <day>{{end}}</day>",
    since: "from <night>{{start}}</night>",
    range: "<night>{{start}}</night> to <day>{{end}}</day>",
    single: "<night>{{start}}</night>",
    separator: ";",
    never: "not visible",
    none: "No night in this period gives you 5 minutes or more: it rarely gets 10° up while the sky is dark enough.",
  },
  approaches: {
    title: "When the Moon passes the planets",
    note: "You can find a planet without knowing any constellations: find the Moon, then look in the direction given. Only passes within 8° that can be seen from {{city}} are listed, with the time they are closest on that night; a fist at arm's length covers about 10°. Choose a date to see the sky at that moment.",
    item: "{{separation}}° from the Moon, {{side}}; the Moon is {{percent}}% lit.",
    hidden: "The Moon hides it for a while; the Moon is {{percent}}% lit.",
  },
  events: {
    title: "Planet events in the next 12 months",
    note: "At opposition, an outer planet is directly opposite the Sun. At greatest elongation, Mercury or Venus appears farthest from the Sun. In a conjunction, two planets appear close together. Elongations and conjunctions only need to be 10° up at dusk or dawn, so some can be seen for just a few minutes. Dates are the best day to look from {{city}}; for events you can't see, they are the local date of the event itself.",
    names: {
      opposition: "{{planet}} at opposition",
      elongation: {
        east: "{{planet}} at greatest eastern elongation",
        west: "{{planet}} at greatest western elongation",
      },
      conjunction: "Conjunction of {{first}} and {{second}}",
    },
    facts: {
      opposition:
        "{{planet}} is opposite the Sun. For a few weeks around this date it is at its closest and brightest.",
      elongation: {
        east: "{{planet}} appears farthest from the Sun, about {{degrees}}° away, in the sky after sunset.",
        west: "{{planet}} appears farthest from the Sun, about {{degrees}}° away, in the sky before sunrise.",
      },
      conjunction: "At their closest they are about {{degrees}}° apart, {{comparison}}.",
      veryClose:
        "At their closest they are less than 0.1° apart and look almost merged to the naked eye.",
    },
    moonWidths: {
      under: "less than the width of a full moon",
      about: "about the width of a full moon",
      over: "slightly more than the width of a full moon",
      many: "about {{count}} full moons side by side",
    },
    views: {
      allNight: "Visible all night ({{start}} to {{end}}), highest at {{time}}, {{position}}.",
      partOfNight: "Visible from {{start}} to {{end}}, highest at {{time}}, {{position}}.",
      binoculars: "You need binoculars or a telescope.",
      nextDay: "{{time}} the next day",
      evening: "Visible in the evening: once it is dark enough at {{time}}, look {{position}}.",
      morning:
        "Visible in the early morning: just before the sky brightens at {{time}}, look {{position}}.",
    },
    hidden: {
      nearSun: "Not visible: too close to the Sun.",
      noDarkness: "Not visible from {{city}}: the sky never gets fully dark at this time of year.",
      belowHorizon: "Not visible from {{city}}: below the horizon once the sky is dark enough.",
      tooLow: "Not visible from {{city}}: less than 10° up once the sky is dark enough.",
      tooBrief:
        "Not visible from {{city}}: at least 10° up for less than 5 minutes once the sky is dark enough.",
    },
    hiddenSummary_one: "{{count}} event you can't see from {{city}}",
    hiddenSummary_other: "{{count}} events you can't see from {{city}}",
    warning:
      "Never point a telescope or binoculars near the Sun to look for a planet. The moment the Sun enters the view, it causes <safety>instant, severe eye injury</safety>. For planets at dawn or dusk, put the telescope away before sunrise, or wait until the Sun has fully set.",
  },
  parades: {
    title: "When is the next planetary alignment?",
    note: "Calculated for {{city}} up to the end of 2035, not counting clouds. Dates before sunrise are for that morning, and their links open the night that began the evening before.",
    next: "In {{city}}, four or more naked-eye planets are next up at once {{session}} from {{start}} to {{end}}.",
    nextDay:
      "In {{city}}, four or more naked-eye planets are next up at once {{session}} on {{start}}.",
    ongoing:
      "In {{city}}, four or more naked-eye planets are up at once {{session}} these days, through {{end}}.",
    complete_one:
      "The best chance to see all five together is <night>{{session}} on {{date}}</night>, for only about {{count}} minute.",
    complete_other:
      "The best chance to see all five together is <night>{{session}} on {{date}}</night>, for only about {{count}} minutes.",
    neverComplete:
      "All five are never at least 10° up at the same time in {{city}} before the end of 2035.",
    none: "Before the end of 2035, four or more naked-eye planets are never at least 10° up at the same time in {{city}}. Now and then they share the sky lower down, where buildings and hills easily hide them.",
    explain:
      "A “planetary alignment” or “planet parade” means several planets in the sky at the same time, not a straight line in space. From Earth, <nasa>the planets always appear along a line</nasa>. We count only the five naked-eye planets, in a dark enough sky, each at least 10° up at the same time for 5 minutes or more. Planets that appear at different times of the same night do not count. All five together is even shorter, so the list for that night shows any planet that is up for less than 5 minutes as not visible. News reports often include Uranus and Neptune, which need binoculars or a telescope, or planets right at the horizon, so they list more of them.",
    sessions: { evening: "after sunset", morning: "before sunrise" },
    range: "{{start}} to {{end}}",
    segment: "{{period}}: ",
    best_one: "Longest on {{date}}, {{from}} to {{to}} (about {{count}} minute)",
    best_other: "Longest on {{date}}, {{from}} to {{to}} (about {{count}} minutes)",
  },
  retrograde: {
    title: "When is Mercury retrograde?",
    note: "Dates are local to {{city}}. For the other planets, the current or next period is listed.",
    now: "Mercury is retrograde now, until {{end}}.",
    next: "Mercury is next retrograde from {{start}} to {{end}}.",
    explain:
      "Mercury does not really go backward: <earthsky>retrograde motion is an illusion seen from Earth</earthsky>. Mercury circles the Sun faster than we do, and each time it overtakes us on the inside it seems to move the other way against the stars for a while. That is an ordinary event that happens three or four times a year, and Mercury is mostly close to the Sun at these times and hard to see. For the outer planets, such as Mars and Jupiter, it is the other way round: they go retrograde when Earth overtakes them, just as a car you overtake seems to slide back.",
    range: "{{start}} to {{end}}",
    ongoing: "{{start}} to {{end}} (retrograde now)",
  },
  faq: {
    title: "Common questions",
    venusOrJupiter: {
      question: "Is that Venus or Jupiter?",
      answer:
        "Start with the time: if it is high in the sky in the middle of the night, it is not Venus. Venus orbits closer to the Sun than we do, so it is <position>only visible before sunrise or after sunset</position>, while Jupiter can be high at midnight. When both are up, the brighter one is Venus; <brightness>Jupiter is much less bright</brightness>.",
    },
    twinkle: {
      question: "Why don't planets twinkle much?",
      answer:
        "Planets hardly twinkle because they are far closer to us than the stars, so they appear as tiny disks rather than points of light. Moving air makes a point of light flicker, but <disc>the light from different parts of a disk evens out</disc>, so its brightness stays steadier. It is not a strict rule: near the horizon, where the light passes through more air, planets can twinkle too.",
    },
    uranusNeptune: {
      question: "Can you see Uranus and Neptune?",
      answer:
        "Yes, but you need equipment. Uranus, at about magnitude 5.7, is just visible to the naked eye only <uranus>under moonless skies free of light pollution, if you know exactly where to look</uranus>. Neptune is fainter still and <neptune>not visible to the naked eye</neptune>. <telescope>NASA recommends a telescope for Uranus and says Neptune absolutely requires one</telescope>. Away from light pollution, experienced observers who know where to look can also spot both <binoculars>through most binoculars</binoculars>, but they look like dim stars, so you need a star chart to tell them apart.",
    },
  },
  sources: {
    title: "Sources and limits",
    engine:
      "Planet positions, brightness and the times they are up are calculated for your city by <engine>Astronomy Engine</engine> when you open the page. The times of planet events, alignments and the periods over the next year were calculated in advance with the same tool. Retrograde periods are calculated in advance in the same way, as the time a planet moves from east to west along the ecliptic as seen from the center of Earth.",
    rules:
      "“Up” means at least 10° above the horizon in a dark enough sky: the Sun 6° below the horizon for the naked-eye planets, and 18° below (full darkness) for Uranus and Neptune. A planet that is up for less than 5 minutes that night counts as not visible. For magnitude, lower numbers are brighter. Only conjunctions closer than 5° between the five naked-eye planets are listed.",
    weather:
      "The conclusion at the top and the cloud cover for each planet are based on the forecast from <met>MET Norway</met>, licensed under <license>CC BY 4.0</license>. The <stargazing>stargazing forecast</stargazing> explains how nights are rated.",
    surfaces:
      "The planet surfaces in the 3D view are from <textures>Solar System Scope</textures> (<license>CC BY 4.0</license>, based on NASA imagery, scaled down for this site). Mars is from the <mars>US Geological Survey's Viking mosaic</mars>.",
    limits:
      "The times a planet is up do not include clouds, and forecasts can be wrong. Light pollution, haze, terrain and buildings are not taken into account.",
  },
} satisfies typeof zhTW;
