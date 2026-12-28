import type zhTW from "../zh-TW/milky-way";

export default {
  meta: {
    title: "When can you see the Milky Way? Tonight and the next 12 months",
    description:
      "Whether you can see the Milky Way tonight from Taipei, Tokyo, Sydney, New York and other cities, what time and where to look, plus every night of the next 12 months with moonlight and the best nights of each month.",
  },
  name: "Milky Way",
  title: "When can you see the Milky Way from {{city}}?",
  windows: {
    sameDay: "{{date}}, {{start}} to {{end}}",
    overnight: "{{date}}, {{start}} to {{end}} the next day",
    early: "{{date}}, {{start}} to {{end}} (before dawn)",
    separator: ", and ",
  },
  nightWindows: {
    sameDay: "{{start}} to {{end}}",
    overnight: "{{start}} to {{end}} the next day",
    early: "{{start}} to {{end}} the next morning",
  },
  duration: {
    minutes: "{{minutes}} min",
    hours: "{{hours}} h",
    both: "{{hours}} h {{minutes}} min",
  },
  answer: {
    visible:
      "Yes, tonight. The brightest part of the Milky Way, its center, is visible {{window}}. It is highest at {{time}}, {{height}} in the {{direction}}.",
    over: "Tonight’s chance to see the brightest part of the Milky Way, its center, is over: {{window}}.",
    hidden:
      "Not tonight. From {{city}} you can’t see the brightest part of the Milky Way, its center: {{reason}}.",
    low: "From {{city}}, the brightest part of the Milky Way, its center, stays very low all year. It only climbs to {{altitude}}°, short of the 10° we count as visible, so it is very hard to see. You need to be south of about 51° N for it to rise above 10°.",
    lowOther:
      "You can still see fainter parts of the Milky Way, such as the stretch through <cyg>Cygnus</cyg>, high in the sky on summer and autumn evenings.",
    next: "The next chance is {{window}}. At its highest it is {{height}} in the {{direction}}.",
    none: "There is no suitable night in the next 12 months.",
    dark: "On any night, you need to be somewhere without light pollution. You can’t see it from a city.",
  },
  heights: { low: "only about {{altitude}}° up", high: "about {{altitude}}° up" },
  reasons: {
    low: "this far north, the center never climbs to 10°",
    twilight: "the sky never gets fully dark",
    sun: "the center is too close to the Sun’s direction, so it isn’t high enough once the sky is dark",
    moon: "the moonlight is too bright",
  },
  chart: {
    title: "When to look, every night for 12 months",
    label:
      "Chart of every night for the next 12 months, {{from}} to {{to}}: when the sky is fully dark, when the center of the Milky Way is high enough, and when there is moonlight. The best dates of each month are listed below the chart.",
    slider: "Choose a date",
    visible: "Visible",
    moonlit: "Too much moonlight",
    dark: "Dark, but the center is too low",
    day: "Day",
    caption:
      "Each strip is one night, from evening to morning. The color marked “Visible” shows when you can see the Milky Way; the gaps are nights with too much moonlight. Between the two thin lines, the center is above 10°.",
    captionLow:
      "Each strip is one night, from evening to morning. The center stays below 10° all year, so no hours are marked as visible.",
    shades: "The background goes from light to dark: daytime, twilight, and a fully dark sky.",
    hint: "Select any night on the chart for its exact times, or use the arrow keys.",
    rules:
      "It counts as visible when the sky is fully dark (the Sun is at least 18° below the horizon), the center is above 10°, and the Moon has set or is less than 15% lit, for at least 30 minutes in a row. Weather, light pollution and terrain are not included.",
  },
  controls: {
    label: "Choose a night",
    previous: "Previous day",
    next: "Next day",
    tonight: "Tonight",
    date: "Go to night (date it begins)",
    submit: "Go",
  },
  detail: {
    title: "Night of {{date}}",
    window: "Visible",
    windowValue: "{{window}} ({{duration}})",
    hidden: "Not visible: {{reason}}.",
    best: "Highest",
    bestValue: "{{time}}, {{altitude}}° in the {{direction}}",
    bestNone: "Below 10° whenever the sky is dark",
    bestTwilight: "The sky is never fully dark",
    moon: "Moon",
    moonValue: "{{phase}}, {{percent}}% lit",
    moonNotes: {
      none: "No moonlight during these hours.",
      thin: "Too thin to matter.",
      sets: "Dark enough once the Moon sets at {{time}}.",
      rises: "Moonlight takes over after moonrise at {{time}}.",
      bright: "It is up for nearly all the hours when the center is high enough.",
    },
  },
  months: {
    title: "The best nights of each month",
    note: "The three longest nights of each month. The hours are for the longest one, in local time in {{city}}. Dates are the day the night begins.",
    range: "{{from}} to {{to}}",
    separator: ", ",
    duration: "up to {{duration}}",
    none: "None: {{reason}}.",
    meteors: "See the coming meteor showers",
  },
  guide: {
    title: "How to see the Milky Way",
    dark: {
      title: "Find a dark place",
      text: "The Milky Way is faint, and street lights or city glow drown it out. <atlas>A third of humanity can’t see it from where they live</atlas>. Get away from the city, to a place without lights nearby and with a clear view to the south.",
      southText:
        "The Milky Way is faint, and street lights or city glow drown it out. <atlas>A third of humanity can’t see it from where they live</atlas>. Get away from the city, to a place without lights nearby and with an open sky.",
    },
    eyes: {
      title: "Give your eyes 20 minutes",
      text: "Your eyes <eyes>take 20 to 30 minutes to adapt fully to the dark</eyes>, and bright light, such as a phone screen, slows this down. If you need light, use red light. The night vision theme on this site is red only.",
    },
    where: {
      title: "Look for Scorpius and Sagittarius",
      text: "The brightest part of the Milky Way <where>is toward Scorpius and Sagittarius</where>. Find the curved tail of <sco>Scorpius</sco>. The center is to its left, near the teapot shape of <sgr>Sagittarius</sgr>.",
      southText:
        "The brightest part of the Milky Way <where>is toward Scorpius and Sagittarius</where>. Find the curved tail of <sco>Scorpius</sco>. The center is between it and the teapot shape of <sgr>Sagittarius</sgr>.",
    },
    look: {
      title: "Expect gray, not color",
      text: "To the naked eye it is a grayish-white band with bright and dark patches, not the colors you see in photos. In dim light, <rods>the cells your eyes rely on can’t tell colors apart</rods>. A camera can collect light for much longer, which brings the colors out.",
    },
    south: {
      title: "It is higher in the Southern Hemisphere",
      text: "The center is 29° south of the celestial equator, so it is <center>low for most of the Northern Hemisphere</center>. By our calculation it reaches about 36° in Taipei and about 85° in Sydney, almost overhead.",
    },
  },
  faq: {
    title: "Common questions",
    taiwan: {
      question: "Which months can you see the Milky Way in Taiwan?",
      answer:
        "The brightest part is visible from about early February to early November. In February you have to wait until around 4 am, and in April until around midnight. Mid-June is the longest, at more than 7 hours. From September, look as soon as it gets dark, because it sets before midnight. Avoid the days around full moon and pick a cloudless night. This is based on our calculations for Taipei and Kaohsiung.",
    },
    eye: {
      question: "Can you see the Milky Way with the naked eye?",
      answer:
        "Yes, without a telescope. The sky has to be dark, and your eyes need <eyes>20 to 30 minutes to adapt</eyes>. It looks like a grayish-white band, not as colorful as in photos.",
    },
    city: {
      question: "Can you see the Milky Way from a city?",
      answer:
        "No. City light brightens the sky and drowns it out. <atlas>A third of humanity can’t see the Milky Way from where they live</atlas>. A bright Moon has the same effect, so we only count the hours without moonlight.",
    },
    winter: {
      question: "Why can’t I see it in the northern winter?",
      answer:
        "What you can’t see in the northern winter is the brightest part. Around December 18 each year, the Sun and the center of the Milky Way are in almost the same direction. They rise and set together, so the center is below the horizon when it is dark. On winter evenings you see <winter>the outer, fainter part of the Milky Way</winter>, such as the stretch next to <ori>Orion</ori>.",
    },
  },
  sources: {
    title: "Method and limits",
    method:
      "The center of the Milky Way is represented by the position of Sagittarius A*. The Sun and Moon come from simplified formulas. Compared with <engine>Astronomy Engine</engine>, the times differ by less than a minute.",
    limits:
      "The lit part of the Moon is taken at the middle of each night. Mountains, buildings, clouds and light pollution are not included, so check the weather before you go.",
  },
} satisfies typeof zhTW;
