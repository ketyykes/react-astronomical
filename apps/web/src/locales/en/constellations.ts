import type zhTW from "../zh-TW/constellations";
import sky from "./sky";

export default {
  meta: {
    title: "Which constellations are visible tonight? Times and charts for all 88",
    description:
      "See which constellations are up in your city tonight, when and where to look, plus the best months, bright stars and a star chart for each of the 88. Any night from 1900 to 2100. Covers Taipei, Hong Kong, Tokyo, Singapore, Sydney, London, New York and more.",
  },
  name: "Constellations",
  title: {
    tonight: "Which constellations can you see from {{city}} tonight?",
    other: "Which constellations can you see from {{city}} on {{date}}?",
  },
  controls: {
    label: "Choose a date",
    date: "Night of (1900 to 2100)",
    previous: "Previous night",
    next: "Next night",
    current: "Tonight",
    submit: "Show",
  },
  night: { tonight: "tonight", other: "that night" },
  // 英文名稱就是拉丁名
  names: {
    ...sky.constellations,
    ant: "Antlia",
    aps: "Apus",
    ara: "Ara",
    cae: "Caelum",
    cam: "Camelopardalis",
    cvn: "Canes Venatici",
    cmi: "Canis Minor",
    car: "Carina",
    cep: "Cepheus",
    cet: "Cetus",
    cha: "Chamaeleon",
    cir: "Circinus",
    col: "Columba",
    com: "Coma Berenices",
    cra: "Corona Australis",
    crb: "Corona Borealis",
    crv: "Corvus",
    crt: "Crater",
    del: "Delphinus",
    dor: "Dorado",
    dra: "Draco",
    equ: "Equuleus",
    eri: "Eridanus",
    for: "Fornax",
    gru: "Grus",
    hor: "Horologium",
    hya: "Hydra",
    hyi: "Hydrus",
    ind: "Indus",
    lac: "Lacerta",
    lmi: "Leo Minor",
    lep: "Lepus",
    lup: "Lupus",
    lyn: "Lynx",
    men: "Mensa",
    mic: "Microscopium",
    mon: "Monoceros",
    mus: "Musca",
    nor: "Norma",
    oct: "Octans",
    pav: "Pavo",
    phe: "Phoenix",
    pic: "Pictor",
    psa: "Piscis Austrinus",
    pup: "Puppis",
    pyx: "Pyxis",
    ret: "Reticulum",
    sge: "Sagitta",
    scl: "Sculptor",
    sct: "Scutum",
    ser: "Serpens",
    sex: "Sextans",
    tel: "Telescopium",
    tri: "Triangulum",
    tra: "Triangulum Australe",
    tuc: "Tucana",
    vel: "Vela",
    vol: "Volans",
    vul: "Vulpecula",
  },
  aliases: {
    aqr: "Water Bearer",
    ari: "Ram",
    cap: "Capricorn",
    cru: "Southern Cross",
    cyg: "Swan Northern Cross",
    lac: "Lizard",
    sco: "Scorpio",
    sgr: "Archer Teapot",
    uma: "Big Dipper Plough Great Bear",
    umi: "Little Dipper Little Bear",
    vir: "Virgin",
  },
  months: {
    single: "in {{month}}",
    range: "from {{from}} to {{to}}",
    nextYear: "{{month}} next year",
  },
  heights: { about: "about {{degrees}}°", under: "less than {{degrees}}°" },
  latitudes: {
    north: "about {{degrees}}° N",
    south: "about {{degrees}}° S",
    equator: "the equator",
    northOf: "north of {{latitude}}",
    southOf: "south of {{latitude}}",
    between: "between {{south}} and {{north}}",
    beyond: "{{latitudes}}",
    slightlyBeyond: "a little farther {{direction}} than {{city}}",
  },
  list: {
    answer:
      "On the night of {{date}}, {{count}} constellations climb at least 10° above the horizon in {{city}}.",
    easy: {
      night: "The easiest to spot are <constellations/>.",
      window: "The easiest to spot during the clearest time: <constellations/>.",
      now: "The easiest to spot right now: <constellations/>.",
      note: " ({{note}})",
      highestAt: "highest at {{time}}",
      direction: { now: "{{direction}}", window: "{{direction}} at {{time}}" },
      overhead: { now: "overhead", window: "overhead at {{time}}" },
    },
    scope:
      "The list starts with the ones that are up {{night}}, then goes through the other seasons. All 88 are here.",
    milkyWay:
      "See also <sky>the star chart for {{night}}</sky> and <objects>the nebulae and clusters up {{night}}</objects>. For the Milky Way, check <milkyWay>which nights and what time</milkyWay>.",
    filter: {
      label: "Find a constellation",
      placeholder: "Orion, Ori, Big Dipper",
      found_one: "{{count}} constellation found",
      found_other: "{{count}} constellations found",
      empty:
        "No constellation matches “{{query}}”. Try an English, Latin or Chinese name, or an abbreviation such as Ori.",
    },
    tonight: {
      title: "Up {{night}}",
      note: "In order of when each one is highest {{night}}, in {{city}} time, with its direction and height at that moment. “Up” means the center of the constellation climbs at least 10° above the horizon after dark; clouds are not taken into account. A fist at arm's length covers about 10°.",
      dusk: "Highest at nightfall",
      evening: "Highest before midnight",
      late: "Highest after midnight",
      dawn: "Highest before dawn",
      position: "{{direction}}, {{altitude}}° up",
      overhead: "near overhead, {{altitude}}° up",
    },
    later: {
      title: "Visible in other seasons",
      note: "Not visible from {{city}} {{night}}, listed by the season that comes next. The month is when each one is highest around 9 p.m., with its direction and height at that time.",
      season: "{{season}} ({{from}} to {{to}})",
      months: "{{from}} to {{to}}",
      seasons: { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" },
    },
    hidden: {
      title: "Very low or out of sight from {{city}}",
      note: "Seen from {{city}}, the center of these constellations never climbs to 10° above the horizon, so buildings, hills and haze easily hide them. Open one to find out where you can see it well.",
      partial: "Only partly visible",
      none: "Too low, or never rises",
      star: "{{star}} is visible",
      stars: "{{count}} stars visible, including {{star}}",
      low: "center reaches {{height}}",
      belowHorizon: "center never rises",
    },
  },
  atlas: {
    title: "The constellations, drawn",
    answer:
      "Lay the people, animals and objects of myth over the real stars, and you can see what each constellation is meant to be and how it joins its neighbors.",
    still:
      "The sky around Orion: the hunter raises his club, with Taurus the bull at upper right and the unicorn of Monoceros to the left.",
    label: "Sky with the constellations drawn in. Use the arrow keys to turn it.",
    previous: "Previous",
    next: "Next",
    play: "Play through",
    pause: "Pause",
    pick: "Choose a constellation",
    tonight: "Highest {{night}} at {{time}}: {{position}}.",
    later: "Not visible {{night}}. Highest around 9 p.m. in {{month}}: {{position}}.",
    partial: "Only partly visible from {{city}}: {{reason}}.",
    hidden: "Very low or out of sight from {{city}}: {{reason}}.",
    link: "Chart and bright stars of {{name}}",
    note: "The stars and lines are in their real positions, with the stars drawn larger. The figures were made by <artist>Johan Meuris</artist> for <stellarium>Stellarium</stellarium> and are used under the <license>Free Art License</license>; here they are resized, colored, faded at the edges and laid over the stars, and the modified versions carry the same license. They are one way to draw them: officially, the 88 constellations are only areas of the sky, with no set figures or lines. Some share a picture: Ophiuchus holds Serpens, the snake, and Carina, Puppis and Vela form one ship. The Milky Way is <map>NASA's image made from star catalogs</map>.",
  },
  detail: {
    meta: {
      title: "When can you see {{name}}? Direction, bright stars and chart",
      hiddenTitle: "Where can you see {{name}}? Latitudes, bright stars and chart",
      description:
        "{{answer}} With a star chart, nearby constellations, and the brightness and distance of {{star}} and other bright stars.",
    },
    best: "{{name}} is highest around 9 p.m. {{months}}. From {{city}}, look {{direction}}, about {{altitude}}° up.",
    bestOverhead:
      "{{name}} is highest around 9 p.m. {{months}}. From {{city}}, it is almost overhead then, about {{altitude}}° up.",
    circumpolar:
      "It never drops below 10° above the horizon in {{city}}, so you can see it all year round.",
    tonight: {
      highest: "Tonight ({{date}}), {{name}} is highest at {{time}}.",
      afterMidnight: "Tonight ({{date}}), {{name}} is highest after midnight, at {{time}}.",
      dusk: "Tonight ({{date}}), {{name}} is highest as soon as the sky is dark: at {{time}} it is in the {{direction}}, about {{altitude}}° up.",
      duskOverhead:
        "Tonight ({{date}}), {{name}} is highest as soon as the sky is dark: at {{time}} it is almost overhead, about {{altitude}}° up.",
      dawn: "Tonight ({{date}}), {{name}} is highest just before dawn: at {{time}} it is in the {{direction}}, about {{altitude}}° up.",
      dawnOverhead:
        "Tonight ({{date}}), {{name}} is highest just before dawn: at {{time}} it is almost overhead, about {{altitude}}° up.",
      none: "You can't see {{name}} tonight ({{date}}). The next good month is {{month}}.",
    },
    // 只在台灣的城市顯示，時刻與仰角以台北和高雄計算
    canopusInTaiwan:
      "Canopus, the brightest star in Carina and the second brightest in the night sky, is <wiki>known in Chinese as the Old Man of the South Pole, a symbol of long life (in Chinese)</wiki>. From Taiwan you can see it around Lunar New Year, low and due south: at about 11:30 pm in early January, just after 9 pm in early February and 7:30 pm in early March. It is about 12° up from Taipei and 15° from Kaohsiung, so you need a clear view to the south.",
    hidden: {
      low: "{{name}} is very hard to see from {{city}}: at its highest, its center is only {{height}} up, too close to the horizon.",
      grazing:
        "{{name}} is very hard to see from {{city}}: at its highest, its center is only {{height}} up, almost on the horizon.",
      belowHorizon: "You can't see {{name}} from {{city}}: its center is always below the horizon.",
      latitude: "You need to be {{place}} to see it well.",
      cities: "Cities on this site where you can see it include <cities/>.",
      cruxInTaiwan:
        "In Taiwan the best chance is from <spots>Kenting</spots> or Lanyu, with open sea to the south: all four main stars rise, the highest to about 11° and the lowest to about 5°. It is highest, due south, around 1 am in mid-March, 11 pm in mid-April and 9 pm in mid-May. The southern horizon has to be free of cloud and haze.",
    },
    partial: {
      low: "You can't see all of {{name}} from {{city}}: at its highest, its center is only {{height}} up, too close to the horizon.",
      grazing:
        "You can't see all of {{name}} from {{city}}: at its highest, its center is only {{height}} up, almost on the horizon.",
      belowHorizon:
        "You can't see all of {{name}} from {{city}}: its center is always below the horizon.",
      star: "You can still see {{star}}, highest around 9 p.m. {{months}}. Look {{direction}}, about {{altitude}}° up.",
      stars:
        "You can still see {{stars}}. The brightest, {{star}}, is highest around 9 p.m. {{months}}. Look {{direction}}, about {{altitude}}° up.",
      latitude: "You need to be {{place}} to see the whole constellation well.",
    },
    note: {
      center: "“Highest” refers to the center of the constellation.",
      star: "“Highest” refers to {{star}}.",
      months: "Months are based on 9 p.m., or on the time it gets dark if that is later.",
      altitude: "A fist at arm's length covers about 10° of sky.",
    },
    chart: {
      label: "Star chart of {{name}} with its lines, bright stars and nearby constellations",
      caption:
        "North is up and east is left. The chart is about {{degrees}}° wide. The dashed line marks the boundary of {{name}}.",
    },
    find: {
      title: "How to find {{name}}",
      stars: "Its brightest stars, in order, are {{stars}}. Lower magnitudes are brighter.",
      star: "{{star}} (magnitude {{magnitude}})",
      bright: "{{star}} is bright enough to see from a city, so begin there.",
      faint:
        "{{name}} has no bright stars. It is hard to see through city lights, so find a dark place.",
      split:
        "Serpens is the only one of the 88 constellations split in two, with Ophiuchus in between.",
      neighbors: "Nearby constellations",
      neighborsNote: "Directions follow the chart: north is up and east is left.",
      center: "Middle",
    },
    stars: {
      title: "Bright stars in {{name}}",
      note: "From brightest to faintest. Brightness is apparent magnitude: the lower the number, the brighter the star. A light-year (ly) is how far light travels in one year, and distances are approximate.",
      // 中文星名的由來，只有中文版顯示
      names: "",
      betelgeuse:
        "The table uses the HYG catalog. The distance to Betelgeuse is not settled, and recent studies put it farther away, from <near>about 550</near> to <far>about 720 light-years</far>.",
      unknown: "Stars marked “—” have no reliable distance, mostly because they are too far away.",
      name: "Name",
      designation: "Label",
      magnitude: "Magnitude",
      distance: "Distance",
      lightYears: "{{distance}} ly",
    },
    depth: {
      title: "What does {{name}} look like from the side?",
      answer:
        "Of the bright stars above, {{near}} is the closest to us at {{nearDistance}}, and {{far}} is the farthest at {{farDistance}}. Leave Earth, and the shape they make in our sky changes.",
      answerReliable:
        "Of the bright stars above with a reliable distance, {{near}} is the closest to us at {{nearDistance}}, and {{far}} is the farthest at {{farDistance}}. Leave Earth, and the shape they make in our sky changes.",
      note: "The thin lines from Earth are our lines of sight, and the arcs mark the distance from Earth. The farther the star, the less certain its distance. Star size shows how bright each star looks from Earth, not its real size.",
      beyond:
        "Hollow stars have no reliable distance. Most are more than 980 light-years away, so they are all drawn at 980 light-years.",
      figure:
        "Diagram of {{name}} seen from the side, described in the text above and the table of bright stars.",
      label: "{{name}} in 3D. Drag or use the arrow keys to look around it",
      earth: "Earth",
      ring: "{{distance}} ly",
      views: { earth: "From Earth", side: "From the side" },
    },
    facts: {
      title: "Key facts",
      area: "Area",
      areaValue: "{{area}} square degrees, number {{rank}} of 88 by size",
      latinName: "Abbreviation",
      latinValue: "{{abbreviation}}",
      latitudes: "Visible from",
      latitudesNote: "Latitudes where the center climbs at least 10° above the horizon",
      origin: "Origin",
      ptolemaic:
        "One of the 48 constellations listed by the Greek astronomer Ptolemy in the 2nd century",
      argo: "Once part of Ptolemy's great ship, Argo Navis. The French astronomer Nicolas-Louis de Lacaille divided it into Carina, Puppis and Vela around {{year}}",
      modern: {
        vopel:
          "Made a separate constellation by the German cartographer Caspar Vopel around {{year}}",
        plancius: "Added by the Dutch cartographer Petrus Plancius around {{year}}",
        "keyser-de-houtman":
          "Added around {{year}}, based on observations from the Southern Hemisphere by the Dutch navigators Pieter Keyser and Frederick de Houtman",
        hevelius: "Added by the Polish astronomer Johannes Hevelius around {{year}}",
        lacaille: "Added by the French astronomer Nicolas-Louis de Lacaille around {{year}}",
      },
    },
    related: {
      title: "Related pages",
      shower:
        "Active every year from {{from}} to {{to}}. The meteors seem to come from near {{name}}.",
      planets: "Which planets are visible tonight",
      planetsNote:
        "Planets pass through {{name}}, so an extra bright point there may be one of them.",
      solarSystemNote:
        "Seen from the Sun, {{name}} is one of the constellations around the outer ring.",
      zodiac: "The Sun's constellation",
      zodiacNote:
        "When the Sun passes through {{name}} each year, and how that compares with astrology.",
      birthday: "The sky on the night you were born",
      birthdayNote:
        "The Sun passes through {{name}} every year. Find out which constellation it was in on your birthday.",
      sky: "The sky over {{city}} tonight",
      skyNote: "Find its place on a chart of the whole sky.",
    },
    adjacent: {
      label: "Previous and next constellations",
      previous: "Previous",
      next: "Next",
    },
  },
  sources: {
    title: "Sources and limits",
    lines:
      "Constellation lines and boundaries come from <celestial>d3-celestial</celestial> (BSD-3-Clause). Areas are calculated from the boundaries.",
    stars:
      "Star positions, magnitudes and distances come from the <hyg>HYG 4.1 catalog</hyg> (<license>CC BY-SA 4.0</license>). We selected the stars and converted distances to light-years.",
    engine:
      "Times, directions and heights are calculated for your city with <engine>Astronomy Engine</engine> when you open the page. Moonlight, weather, light pollution and terrain are not included.",
    origins:
      "Sources differ slightly on who introduced the modern constellations and when, so the years are approximate.",
  },
} satisfies typeof zhTW;
