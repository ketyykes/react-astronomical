import type zhTW from "../zh-TW/tiangong";

export default {
  meta: {
    title: "When can you see China's Tiangong space station? Pass times by city",
    description:
      "The next date and time you can see China's Tiangong space station with the naked eye, which way to look and how high it climbs, plus every visible pass in the next 7 days, its path on a star chart, where it is now, and how to tell it from the International Space Station.",
  },
  name: "Tiangong passes",
  title: "Tiangong space station passes over {{city}}",
  missing:
    "Tiangong passes cannot be predicted right now, because no orbit data from the past 7 days is available and times based on older data would be wrong. Please check back in a while, or use <heavensAbove>Heavens-Above</heavensAbove>.",
  faq: {
    title: "Common questions",
    look: {
      question: "What does the Tiangong space station look like?",
      answer:
        "Tiangong looks like a bright star moving steadily, without flashing, and it crosses the sky within a few minutes. <astroviewer>You can see it with the naked eye, though it is smaller than the International Space Station and therefore fainter</astroviewer>.",
    },
    tell: {
      question: "How do you know whether you saw Tiangong or the International Space Station?",
      answer:
        "Compare the time and direction, because the two are hard to tell apart by looks alone. Check the list on this page first, then the <iss>International Space Station passes</iss>. If neither matches, it may have been a plane or another satellite.",
    },
    where: {
      question: "Where on Earth can you see Tiangong?",
      answer:
        "Anywhere between about 53° north and 53° south has a chance, including Taiwan, Hong Kong, Japan and the contiguous United States. Tiangong's <orbit>orbit is tilted by about 41.5°</orbit>, so it never flies farther north than about 41.6° N. Farther north it stays low in the south: from London it climbs to only about 14°. We worked out this range from the height of the orbit, counting passes at least 10° above the horizon.",
    },
    gaps: {
      question: "Why does Tiangong suddenly disappear, or stay out of sight for days?",
      answer:
        "What you see is sunlight reflected by Tiangong, so it vanishes when it flies into Earth's shadow. That means it is only visible when the ground is dark while the station, high above, is still in sunlight. When its passes fall in daylight or late at night for several days in a row, you cannot see it on any of them.",
    },
    crew: {
      question: "Who is on Tiangong now?",
      answer:
        "Crews change every few months, but some astronauts stay longer than the rest of their crew and others visit only briefly, so the names on the latest launch are not always who is there now. For the latest news, see the <cmse>China Manned Space Agency (in Chinese)</cmse>.",
    },
  },
  source:
    "Pass times and Tiangong's current position are calculated from orbit data provided by the <tle>TLE API</tle>, which gets it from <celestrak>CelesTrak</celestrak>. We use the entry for the Mengtian module, which is permanently docked to Tiangong, dated {{date}} at {{time}} ({{city}} time).",
} satisfies typeof zhTW;
