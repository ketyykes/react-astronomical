import type zhTW from "../zh-TW/eclipses";

export default {
  meta: {
    title: "Solar and lunar eclipse dates | The next eclipse you can see",
    description:
      "Every solar and lunar eclipse of the next 10 years, with its date, type and visibility. Pick a city such as Taipei, Tokyo, London or New York to see which one you can watch next and how much is covered.",
  },
  title: "Solar and lunar eclipses",
  solar: {
    total: "total solar eclipse",
    annular: "annular solar eclipse",
    hybrid: "hybrid solar eclipse",
    partial: "partial solar eclipse",
  },
  lunar: {
    total: "total lunar eclipse",
    partial: "partial lunar eclipse",
    penumbral: "penumbral lunar eclipse",
  },
  contacts: {
    penumbralBegin: "Penumbral phase begins",
    partialBegin: "First contact (partial phase begins)",
    totalBegin: "Second contact (full phase begins)",
    peak: "Maximum eclipse",
    totalEnd: "Third contact (full phase ends)",
    partialEnd: "Fourth contact (partial phase ends)",
    penumbralEnd: "Penumbral phase ends",
  },
  answer: {
    solar:
      "The next solar eclipse visible from {{city}} is the <event>{{kind}} on {{date}}</event>: {{detail}}.",
    solarNone: "No solar eclipse is visible from {{city}} through 2050.",
    solarDetail: {
      total: "it peaks at {{time}}, with the Sun completely covered for about {{duration}}",
      annular:
        "it peaks at {{time}}, with a ring of sunlight for about {{duration}} and about {{percent}}% of the Sun covered",
      partial: "it peaks at {{time}}, with about {{percent}}% of the Sun covered",
      atSunrise: "it is deepest at sunrise ({{time}}), with about {{percent}}% of the Sun covered",
      atSunset: "it is deepest at sunset ({{time}}), with about {{percent}}% of the Sun covered",
    },
    solarElsewhere: {
      total: "Other places will see the same eclipse as total.",
      annular: "Other places will see the same eclipse as annular.",
      hybrid: "This is a hybrid eclipse: other places will see it as total or annular.",
    },
    lunar:
      "The next lunar eclipse visible from {{city}} is the <event>{{kind}} on {{date}}</event>: {{detail}}.",
    lunarNone: "No total or partial lunar eclipse is visible from {{city}} through 2050.",
    lunarDetail: {
      total:
        "it peaks at {{time}}, with the Moon fully inside Earth's umbra for about {{duration}}",
      totalCut: "you can watch from {{begin}} to {{end}}, including about {{duration}} of totality",
      totalMissed:
        "the Moon is below the horizon during totality, so you only see the partial phase from {{begin}} to {{end}}",
      partial: "it peaks at {{time}}, with about {{percent}}% of the Moon inside Earth's umbra",
      partialCut:
        "the Moon is below the horizon at maximum, but you can watch from {{begin}} to {{end}}",
    },
    penumbralNote:
      "Penumbral lunar eclipses are not counted as visible: they only dim the Moon slightly, which is nearly impossible to notice with the naked eye.",
    minutes: "{{minutes}} min",
    minutesSeconds: "{{minutes}} min {{seconds}} s",
  },
  list: {
    title: "Eclipses in the next 10 years",
    note: "Dates are local to {{city}}. Coverage is by area and only counts while the Sun is above the horizon.",
    filterLabel: "Filter the list",
    showAll: "Show all",
    showVisible: "Only show visible",
    visibility: {
      total: "Visible as total",
      annular: "Visible as annular",
      partial: "Visible, {{percent}}% covered",
      all: "Visible throughout",
      part: "Partly visible",
      faint: "Too faint to notice",
      none: "Not visible",
    },
  },
  faq: {
    title: "Common questions",
    safety: {
      question: "Can you look at a solar eclipse with the naked eye?",
      answer:
        "It is not safe to look at a solar eclipse with the naked eye, except during the few minutes of a total eclipse when the Sun is completely covered. For partial and annular eclipses, and every other phase of a total one, wear eclipse glasses that meet the ISO 12312-2 standard; ordinary sunglasses and photographic film do not block the light that damages your retina. Never look through a telescope, binoculars or a camera while wearing eclipse glasses, because those need a solar filter on the front of the lens. See <nasa>NASA's eclipse safety guide</nasa> for details.",
    },
    kinds: {
      question: "What is the difference between total, annular and partial solar eclipses?",
      answer:
        "The difference is how much of the Sun the Moon covers: all of it in a total eclipse, all but an outer ring in an annular eclipse, and only part of it in a partial eclipse. When the Moon is closer to Earth it looks larger than the Sun and can cause a total eclipse; when it is farther away it looks smaller and leaves a ring. Only a narrow path sees the total or annular phase, while wide areas on both sides see a partial eclipse. In a hybrid eclipse, some places see it as total and others as annular.",
    },
    frequency: {
      question: "Why isn't there a solar eclipse every month?",
      answer:
        "There isn't a solar eclipse every month because the Moon's orbit is tilted by about 5° relative to Earth's, so the Moon's shadow passes above or below Earth at most new moons. It only sweeps across Earth when a new moon happens near the points where the two orbital planes cross, which is about every six months. That gives 2 to 5 solar eclipses a year worldwide, though any one place may see none of them. Lunar eclipses work the same way, but at full moon.",
    },
  },
} satisfies typeof zhTW;
