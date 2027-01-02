import type zhTW from "../zh-TW/exoplanets";

export default {
  meta: {
    title: "Exoplanets: the closest exoplanet to Earth and how they compare",
    description:
      "More than 6,000 exoplanets are confirmed, and the closest exoplanet to Earth is Proxima Centauri b, 4.24 light-years away. Compare them with Earth and Jupiter on one chart, and see how long a year lasts there, how big the sun looks and how long the trip would take.",
  },
  name: "Exoplanets",
  title: "Every known exoplanet",
  answer:
    "As of {{date}}, there are {{total}} confirmed exoplanets. The closest to Earth is {{nearest}}, {{distance}} light-years away.",
  scope:
    "An exoplanet is a planet outside the solar system. The total comes from the NASA Exoplanet Archive and includes a few planets that are still disputed but listed there as confirmed.",
  stars: {
    "Proxima Cen": "Proxima Centauri",
    Barnard: "Barnard's Star",
    "eps Eri": "Epsilon Eridani",
    "tau Cet": "Tau Ceti",
    "eps Ind A": "Epsilon Indi A",
    "Teegarden's Star": "Teegarden's Star",
    Kapteyn: "Kapteyn's Star",
    "51 Peg": "51 Pegasi",
    "55 Cnc": "55 Cancri",
    "47 UMa": "47 Ursae Majoris",
    "61 Vir": "61 Virginis",
    "70 Vir": "70 Virginis",
    "51 Eri": "51 Eridani",
    "16 Cyg B": "16 Cygni B",
    "ups And": "Upsilon Andromedae",
    "tau Boo": "Tau Boötis",
    "bet Pic": "Beta Pictoris",
    "gam Cep": "Gamma Cephei",
    "alf Tau": "Aldebaran",
    "AU Mic": "AU Microscopii",
  },
  kepler: "Kepler-",
  search: {
    label: "Find a planet",
    placeholder: "Try Proxima or TRAPPIST-1",
    results_one: "{{count}} result",
    results_other: "{{count}} results",
    limited: "{{total}} results, showing the first {{limit}}",
    none: "No planet with that name",
    failed: "The full set did not load, so only the planets listed below can be found",
  },
  chart: {
    label:
      "Exoplanet chart: planets that get more starlight are farther left, larger planets are higher up",
    hint: "Click or tap any point to select that planet. Then use the arrow keys to move to its neighbors.",
    starlight: "Starlight received (Earth = 1)",
    radius: "Size (Earth = 1)",
    hot: "Hotter",
    cold: "Colder",
    water: "Temperature may suit liquid water",
    sizes: { jupiter: "Jupiter-size", neptune: "Neptune-size", earth: "Earth-size" },
    legend: {
      measured: "Size measured",
      estimated: "Size estimated",
      solarSystem: "Solar system planet",
      selected: "Selected planet",
    },
    readout: "Size {{radius}}, starlight {{starlight}}",
    notCharted: "Not on the chart (missing data)",
    loading: "Loading all planets…",
    failed:
      "The full set of planets could not be loaded. The chart shows only the planets listed below, and you can still select them.",
    planetFailed: "The planet in the link could not be loaded, so this shows {{planet}} instead.",
    planetNotFound: "The planet in the link was not found, so this shows {{planet}} instead.",
    noScript: "Without JavaScript, the chart shows only the planets listed below.",
    caption:
      "Both size and starlight are known for {{charted}} planets. For {{estimated}} of them, the size is estimated from the mass or a model, not measured. The other {{missing}} lack one or the other, or have values that clearly contradict each other, and are not on the chart.",
    gap: "The lower right is almost empty, but that doesn't mean there are no planets there: <nasa>small planets far from their stars are hard to find</nasa>.",
    waterNote:
      "The band marks where the temperature could allow liquid water: 0.2 to 1.8 times the starlight Earth gets, based on the wider limits <kopparapu>calculated by Kopparapu et al. in 2014</kopparapu>. The range is different for every star, and whether there is any water also depends on the atmosphere.",
  },
  noData: "No data yet",
  details: {
    label: "Selected planet",
    distance: "Distance from Earth",
    distanceValue: "{{value}} light-years",
    size: "Size",
    sizeMeasured: "{{value}} × Earth",
    sizeEstimated: "About {{value}} × Earth (estimated)",
    year: "Discovered",
    method: "Found by",
    controversial:
      "Some studies question whether this is a planet. The archive still lists it as confirmed.",
    source: "Full data in the NASA archive",
  },
  methods: {
    transit: "Transit",
    radialVelocity: "Radial velocity",
    microlensing: "Gravitational microlensing",
    imaging: "Direct imaging",
    transitTiming: "Transit timing",
    eclipseTiming: "Eclipse timing",
    astrometry: "Astrometry",
    orbitalBrightness: "Brightness changes along the orbit",
    pulsarTiming: "Pulsar timing",
    pulsationTiming: "Stellar pulsation timing",
    diskKinematics: "Motion in the disk",
  },
  standing: {
    title: "What would it be like there?",
    note: "The star's size and color are calculated from data, ignoring any atmosphere; if there are two stars, only the one listed in the archive is counted. No one has seen the ground of an exoplanet: the rock, ice, lava and clouds are illustrations guessed from the planet's size and starlight, and so are the star's surface patterns and glow, the overall brightness and the background stars. Very small stars are drawn as visible points. Gas planets have no ground, so the view is from the cloud tops and weight is for the top of the atmosphere.",
    view: "View from the planet; drag or use the arrow keys to look around",
    noStar: "The star is not drawn because its size is not in the data.",
    noSize: "Only the sky is drawn because the size of this planet is unknown.",
    picks: "Try another planet",
    sun: "The Sun from Earth",
    star: "The star from this planet",
    starSize: "How big the star looks",
    starSizeValue: "About {{value}} times as wide as the Sun",
    yearLength: "Length of a year",
    hours: "About {{value}} hours",
    days: "About {{value}} days",
    years: "About {{value}} Earth years",
    starlight: "Starlight received",
    starlightValue: "{{value}} × Earth",
    weight: "Your weight",
    weightValue: "{{value}} × Earth: 60 kg would feel like {{kilograms}} kg",
    noWeight: "No reliable size or mass yet",
    light: "Trip at the speed of light",
    lightValue: "{{value}} years",
    voyager: "Trip at Voyager 1's speed",
    voyagerValue: "About {{value}} years",
  },
  table: {
    planet: "Planet",
    distance: "Distance (light-years)",
    size: "Size (Earth = 1)",
    starlight: "Starlight (Earth = 1)",
    estimated: "about {{value}}",
  },
  nearest: {
    title: "The closest exoplanets to Earth",
    note: "Planets of the same star are equally far from Earth, so any that tie for tenth place are listed too. Sizes marked “about” are estimated from the mass. GJ 411 and HD 95735 are two names for the same star, Lalande 21185. Luhman 16 b has about 29 times the mass of Jupiter and is closer to a brown dwarf, but the archive lists it as a planet.",
  },
  similar: {
    title: "Closest to Earth in size and starlight",
    note: "Only size and starlight are compared. As of {{date}}, it is not known whether any of these planets has an atmosphere or water. The size must be measured and be 0.8 to 1.25 times Earth's. The starlight must be between what Mars (0.43) and Venus (1.91) get. Disputed planets are left out.",
  },
  notable: {
    title: "Planets worth knowing",
    note: "Some were firsts, some are extreme and some are still being worked out. The research is described as of {{date}}.",
    planets: {
      "proxima-cen-b":
        "The closest exoplanet to us, found in 2016 from <eso>a tiny back-and-forth wobble of its star</eso>. The star has strong flares, and as of {{date}}, nobody knows whether the planet has an atmosphere.",
      "51-peg-b":
        "The first planet found around a Sun-like star. It was announced in 1995 and earned its discoverers a share of the <nobel>2019 Nobel Prize in Physics</nobel>. It is a gas giant like Jupiter, but it circles its star in just over four days.",
      "psr-b1257-12-c":
        "One of <nasa>the first exoplanets ever confirmed</nasa>, announced in 1992. It doesn't orbit an ordinary star but a pulsar, an extremely dense object that spins very fast.",
      "trappist-1-e":
        "Its star has seven planets about the size of Earth, and this is the fourth one out. The Webb telescope has been <webb>checking whether it has an atmosphere</webb>, with no firm answer as of {{date}}.",
      "kepler-186-f":
        "When it was announced in 2014, it was the first <first>Earth-size planet at a temperature that could allow liquid water</first>. Later work found the evidence too weak, so <doubt>whether it is a planet at all is disputed</doubt>.",
      "k2-18-b":
        "Its atmosphere contains <webb>methane and carbon dioxide</webb>. In 2025 one team reported possible signs of a molecule linked to life, but <doubt>others who reanalyzed the data found the evidence insufficient</doubt>. This is not a discovery of life, and as of {{date}}, more observations are needed.",
      "55-cnc-e":
        "A year here lasts less than 18 hours, and the surface is <esa>probably an ocean of magma</esa>. Webb observations published in 2024 suggest that it may have an atmosphere. As of {{date}}, there is no agreement on what it is made of.",
      "hd-189733-b":
        "A deep blue gas giant, though the blue doesn't come from oceans. Winds blow at about 7,000 km/h, and <nasa>it may rain glass, sideways</nasa>.",
      "kepler-16-b":
        "It <doyle>orbits two stars at once</doyle>, so its sky has two suns. It is close to Saturn in size and mass and takes 229 days to go around.",
      "lhs-1140-b":
        "It is 1.7 times as wide as Earth but less dense than a rocky planet should be. It may hold a lot of water. Webb observations <webb>argue against a hydrogen-rich atmosphere</webb>. In 2026 one team reported <helium>helium escaping from its atmosphere</helium>, but <doubt>Webb, observing at other times, did not see it</doubt>. As of {{date}}, it is not clear whether the planet has an atmosphere at all.",
      "toi-700-e":
        "Only slightly smaller than Earth. <tess>Both it and its larger neighbor TOI-700 d could be at the right temperature for liquid water</tess>, if they have a suitable atmosphere.",
      "wasp-12-b":
        "It is so close to its star that a year lasts only 26 hours, and <decay>its orbit is slowly shrinking</decay>. The Hubble telescope found that it reflects almost no light and is <hubble>as black as asphalt</hubble>.",
    },
  },
  faq: {
    title: "Common questions",
    find: {
      question: "How are exoplanets found?",
      answer:
        "Mostly by watching for stars that dim at regular intervals. A planet passing in front of its star blocks a little of the light. This is called the <transit>transit method</transit>, and about three quarters of the planets in the archive were found this way. About a fifth were found with the <wobble>radial velocity method</wobble>: the planet tugs on its star, and the star's light shifts as it wobbles. Very few have been photographed directly.",
    },
    candidates: {
      question: "What is the difference between a candidate and a confirmed planet?",
      answer:
        "A candidate is a signal that looks like a planet but has not been proven, and some turn out to be something else. Only after further observations with other telescopes <nasa>does it count as confirmed</nasa>. Thousands of candidates are still waiting, which is why the totals you see on different sites vary so much. This page lists confirmed planets only.",
    },
    second: {
      question: "Is there a second Earth?",
      answer:
        "As of {{date}}, none has been found. A few planets are close to Earth in size and in the starlight they get, but nobody knows whether they have an atmosphere or water. The Webb telescope has observed one of them, <webb>TRAPPIST-1 e</webb>, without finding a definite atmosphere.",
    },
    travel: {
      question: "Could we travel to an exoplanet?",
      answer:
        "Not with today's technology. Even the closest one, Proxima Centauri b, is <nasa>about 4 light-years away</nasa>, so light itself takes more than four years. <voyager>Voyager 1</voyager> covers about 17 km every second, and at that speed the trip would take roughly 75,000 years.",
    },
    names: {
      question: "Why do exoplanets have such strange names?",
      answer:
        "Because most are simply named after their star's catalog number. The first part is the telescope that found the planet, or the catalog that lists the star, plus a number. The lowercase letter gives <naming>the order of discovery, starting with b</naming>. HD 189733 b, for example, is the first planet found around star number 189733 in the HD catalog. Some planets also have official names: 51 Pegasi b is called Dimidium.",
    },
  },
  sources: {
    title: "Sources",
    data: "Planet data come from the <composite>Planetary Systems Composite Parameters</composite> table of the <archive>NASA Exoplanet Archive</archive>, retrieved on {{date}}. The archive combines the most complete set of values for each planet, so they may come from different studies. For GJ 411 b and four others the listed distance does not match the parallax in the same table, so we use the parallax. The archive has no distance for Luhman 16 b; ours comes from <luhman>a 2024 parallax measurement</luhman>.",
    estimates:
      "Where a size has not been measured, the archive usually estimates it from <calculation>a statistical relation between mass and size</calculation>. For planets seen directly, researchers work it out with models. Sizes of the solar system planets come from <nssdc>NASA's planetary fact sheet</nssdc>. Star colors are drawn from their temperatures and are approximate.",
    acknowledgement: "Acknowledgment requested by the archive:",
  },
} satisfies typeof zhTW;
