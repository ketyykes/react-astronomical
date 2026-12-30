import type zhTW from "../zh-TW/calendar";

export default {
  meta: {
    title: "Astronomy calendar: eclipses, meteor showers and full moons by year",
    description:
      "A month-by-month list of the year's eclipses, meteor showers, new and full moons, oppositions, conjunctions and the 24 solar terms. There is a page for every year from 2026 to 2035; this address leads to the current one.",
  },
  year: {
    title: "{{year}} astronomy calendar",
    fullMoons: "Full moons and supermoons in {{year}}",
    meta: {
      title: "{{year}} astronomy calendar: eclipses, meteor showers and full moons",
      description:
        "{{summary}} See the dates of every meteor shower, new and full moon, opposition, conjunction and solar term in {{year}}, with local viewing times for Taipei, Tokyo, London, New York and more.",
    },
  },
  navigation: {
    switch: "Change year",
    label: "Other years",
    previous: "Previous year",
    next: "Next year",
  },
  summary: {
    solarCount_one: "{{count}} solar eclipse",
    solarCount_other: "{{count}} solar eclipses",
    lunarCount_one: "{{count}} lunar eclipse",
    lunarCount_other: "{{count}} lunar eclipses",
    umbralCount_one: "{{count}} total or partial lunar eclipse",
    umbralCount_other: "{{count}} total or partial lunar eclipses",
    world: {
      noPenumbral: "{{year}} has {{solar}} and {{lunar}}.",
      somePenumbral_one:
        "{{year}} has {{solar}} and {{lunar}}, {{count}} of which is penumbral and nearly impossible to notice.",
      somePenumbral_other:
        "{{year}} has {{solar}} and {{lunar}}, {{count}} of which are penumbral and nearly impossible to notice.",
      allPenumbral:
        "{{year}} has {{solar}} and {{lunar}}, but the lunar ones are all penumbral and nearly impossible to notice.",
    },
    city: {
      both: "From {{city}} you can see {{solar}} and {{lunar}}.",
      solarOnly: "From {{city}} you can see {{solar}}, but no total or partial lunar eclipse.",
      lunarOnly: "From {{city}} you can see {{lunar}}, but no solar eclipse.",
      none: "No solar eclipse is visible from {{city}}, and no total or partial lunar eclipse either.",
    },
  },
  highlights: {
    title: "Highlights of {{year}}",
    note: "Up to six events, in date order. Eclipses you can see take priority, followed by total solar eclipses elsewhere, Mars at opposition, strong meteor showers without much moonlight, the largest full moon, and planets very close together. Annular eclipses elsewhere fill any space left. “Supermoon” has no agreed definition, so only the full moon closest to Earth is listed.",
    fullMoonName: "Largest full moon of {{year}}",
    solarTotal:
      "Total from {{city}}: the Sun is completely covered for about {{duration}} around {{time}}.",
    solarAnnular:
      "Annular from {{city}}: only a ring of sunlight is left for about {{duration}} around {{time}}.",
    solarPartial:
      "Partial from {{city}}: deepest at {{time}}, with {{percent}}% of the Sun covered.",
    solarHidden: "{{text}}.",
    totalAt:
      "The Sun is completely covered for about {{duration}} at the deepest point ({{region}}).",
    annularAt: "A ring of sunlight lasts up to about {{duration}} ({{region}}).",
    lunarTotal:
      "The whole Moon turns dark red, and you need no equipment to see it. Visible from {{period}}, deepest at {{time}}.",
    lunarPartial:
      "Earth's shadow covers {{percent}}% of the Moon, and you need no equipment to see it. Visible from {{period}}, deepest at {{time}}.",
    lunarSlight:
      "Earth's shadow only grazes the Moon: even at its deepest ({{time}}) just a sliver of the edge darkens, which is easy to miss. Visible from {{period}}.",
    lunarMoonset:
      "The whole Moon turns dark red, and you need no equipment to see it. Visible from {{period}}; totality starts at {{totalBegin}}, and the Moon sets at {{moonset}} before maximum eclipse.",
    lunarTotalityHidden:
      "The partial phase is visible from {{period}}; the Moon is below the horizon during totality.",
    meteorShower:
      "About {{rate}} meteors per hour under an ideal dark sky, with {{moon}}. Best from {{period}}.",
    mars: "Mars is at its closest and brightest, which happens about once every two years. Visible to the naked eye from {{period}}.",
    conjunction:
      "About {{degrees}}° apart at their closest (a full moon is about 0.5° wide). {{look}}.",
    fullMoon:
      "About {{distance}} km from Earth, so it looks about {{percent}}% wider than the smallest full moon of {{year}}. {{view}}.",
  },
  months: {
    title: "Month by month",
    note: "Dates and times are local to {{city}}. Events that run past midnight are listed on the day they start. Meteor counts assume a dark sky without light pollution; expect far fewer in a city.",
    terms:
      "At opposition a planet is directly opposite the Sun and up all night. At greatest elongation Mercury or Venus appears farthest from the Sun, which makes it easier to find.",
    safety:
      "Watch a solar eclipse only through eclipse glasses that meet ISO 12312-2; ordinary sunglasses are not safe. Never search near the Sun for a planet with a telescope or binoculars.",
  },
  solarTerms: {
    title: "The 24 solar terms of {{year}}",
    note: "Local time in {{city}}. The traditional East Asian calendar marks a term each time the Sun moves 15° along the ecliptic, so the dates shift by less than two days from year to year. Calculated by this site; within 1 minute of Taiwan's Central Weather Administration.",
    southern: "The names follow the seasons of the northern hemisphere, the reverse of those here.",
    now: {
      today: "Today is {{name}}; the exact moment is <nowrap>{{time}}</nowrap>.",
      since: "The current solar term is {{name}}, which began on <nowrap>{{date}}</nowrap>.",
      tomorrow:
        "Next is {{name}}, which begins tomorrow, <nowrap>{{date}}</nowrap>, at <nowrap>{{time}}</nowrap>.",
      next: "Next is {{name}} on <nowrap>{{date}}</nowrap> at <nowrap>{{time}}</nowrap>, <nowrap>in {{days}} days</nowrap>.",
    },
    current: "now",
    names: {
      minorCold: "Minor Cold",
      majorCold: "Major Cold",
      startOfSpring: "Start of Spring",
      rainWater: "Rain Water",
      awakeningOfInsects: "Awakening of Insects",
      springEquinox: "Spring Equinox",
      clearAndBright: "Clear and Bright",
      grainRain: "Grain Rain",
      startOfSummer: "Start of Summer",
      grainBuds: "Grain Buds",
      grainInEar: "Grain in Ear",
      summerSolstice: "Summer Solstice",
      minorHeat: "Minor Heat",
      majorHeat: "Major Heat",
      startOfAutumn: "Start of Autumn",
      endOfHeat: "End of Heat",
      whiteDew: "White Dew",
      autumnEquinox: "Autumn Equinox",
      coldDew: "Cold Dew",
      frostDescent: "Frost Descent",
      startOfWinter: "Start of Winter",
      minorSnow: "Minor Snow",
      majorSnow: "Major Snow",
      winterSolstice: "Winter Solstice",
    },
  },
  period: {
    evening: "{{begin}} to {{end}}",
    overnight: "{{begin}} to {{end}} the next day",
    early: "{{begin}} to {{end}}, before dawn",
  },
  nextDay: "{{time}} the next day",
  elsewhere: {
    none: "Not visible from {{city}}",
    some: "Not visible from {{city}}; {{places}}",
    penumbral:
      "Not visible from {{city}}; the Moon is up in {{cities}}, but the change is nearly impossible to notice there too",
    total: "total from {{cities}}",
    annular: "annular from {{cities}}",
    partial: "partial from {{cities}}",
    separator: ", ",
  },
  seasons: {
    marchEquinox: "March equinox",
    juneSolstice: "June solstice",
    septemberEquinox: "September equinox",
    decemberSolstice: "December solstice",
  },
  newMoon: "New moon",
  details: {
    solarTotal: "Total from {{city}}, with the Sun completely covered at {{time}}",
    solarAnnular: "Annular from {{city}}, with a ring of sunlight at {{time}}",
    solarPartial: "Partial from {{city}}, deepest at {{time}} with {{percent}}% of the Sun covered",
    lunarTotal: "Visible from {{period}}, with the Moon fully inside Earth's umbra at {{time}}",
    lunarPartial:
      "Visible from {{period}}, deepest at {{time}} with {{percent}}% of the Moon in Earth's umbra",
    lunarTotalityHidden:
      "Partial phase visible from {{period}}; the Moon is below the horizon during totality",
    lunarSlight:
      "Visible from {{period}}, but only a sliver of the edge darkens, which is easy to miss",
    lunarMoonset:
      "Visible from {{period}}; totality starts at {{totalBegin}}, and the Moon sets at {{moonset}} before maximum eclipse",
    lunarPenumbral: "Deepest at {{time}}, but nearly impossible to notice",
    lunarPenumbralHidden:
      "Nothing to see: the change is slight, and the Moon is below the horizon at maximum, {{peak}}",
    eclipsePolar: "Not visible from {{city}}, mostly visible at high latitudes",
    greatest: "{{text}}; longest: {{region}}",
    meteorShower: "Best from {{period}}, about {{rate}} per hour in a dark sky, {{moon}}",
    fullMoon: "Fullest at {{time}}, visible all that night",
    newMoon: "Dark skies for a few nights either side",
    fullMoonEarly: "Fullest at {{time}}, visible all night from the evening before",
    fullMoonMorning: "Fullest at {{time}}; looks full the night before and that night",
    largestFullMoon: "{{text}}; the largest of {{year}}, about {{distance}} km from Earth",
    opposition: "Visible from {{period}}, as bright as it gets about once a year",
    marsOpposition: "Visible from {{period}}, as bright as it gets about once every two years",
    binocularsOpposition: "Visible from {{period}} with binoculars or a telescope",
    lookMorning: "Look {{direction}} at {{time}}, before sunrise",
    lookEvening: "Look {{direction}} at {{time}}, after sunset",
    conjunction: "{{look}}; about {{degrees}}° apart at their closest",
    moonApproach: "Closest at {{time}}, {{degrees}}° apart",
    moonHidesPlanet: "Hidden by the Moon for a while; behind it at {{time}}",
    afterMidnight: "{{time}} before dawn",
    beforeDawn: "{{time}} before sunrise",
    elongation: "{{look}}; about {{degrees}}° from the Sun",
    planetHidden: {
      nearSun: "Not visible from {{city}}, too close to the Sun",
      noDarkness: "Not visible from {{city}}, as the sky never gets fully dark",
      belowHorizon: "Not visible from {{city}}, below the horizon once the sky is dark",
      tooLow: "Not visible from {{city}}, less than 10° up once the sky is dark",
      tooBrief:
        "Not visible from {{city}}, at least 10° up for less than 5 minutes once it is dark",
    },
    season: {
      north: {
        marchEquinox: "Sun over the equator at {{time}}; day and night are about equal",
        juneSolstice: "Sun at its northernmost at {{time}}; longest day in the Northern Hemisphere",
        septemberEquinox: "Sun over the equator at {{time}}; day and night are about equal",
        decemberSolstice:
          "Sun at its southernmost at {{time}}; shortest day in the Northern Hemisphere",
      },
      south: {
        marchEquinox:
          "Sun over the equator at {{time}}; seasons are reversed in the Southern Hemisphere, so autumn begins in {{city}}",
        juneSolstice:
          "Sun at its northernmost at {{time}}; seasons are reversed in the Southern Hemisphere, so this is the shortest day in {{city}}",
        septemberEquinox:
          "Sun over the equator at {{time}}; seasons are reversed in the Southern Hemisphere, so spring begins in {{city}}",
        decemberSolstice:
          "Sun at its southernmost at {{time}}; seasons are reversed in the Southern Hemisphere, so this is the longest day in {{city}}",
      },
    },
  },
  subscribe: {
    title: "Subscribe to events in {{city}}",
    note: "Covers what you can see in the next 12 months, not just {{year}}.",
  },
} satisfies typeof zhTW;
