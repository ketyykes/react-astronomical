import type zhTW from "../zh-TW/moon";

export default {
  meta: {
    title: "Moon phases | Tonight's Moon, full moon times and calendar",
    monthTitle: "Moon phase tonight, {{month}} calendar and full moon times",
    description:
      "Today's Moon phase, how much of it is lit, moonrise and moonset, and the date and time of the next full and new moon. Includes a Moon phase calendar for every month from 1900 to 2100, in the local time of your city.",
  },
  name: "Moon phases",
  title: "Tonight's Moon over {{city}}",
  answer: {
    now: "At {{time}} on {{date}} in {{city}}, the Moon is in its {{phase}} phase, {{percent}}% lit.",
    near: "At {{time}} on {{date}} in {{city}}, the Moon is close to {{phase}}, {{percent}}% lit.",
    next: "The next {{phase}} is on {{date}} at {{time}}, {{countdown}}.",
    today: "later today",
    tomorrow: "tomorrow",
    days: "{{days}} days from now",
  },
  disc: {
    label: "The Moon as seen from {{city}}: {{phase}}, {{percent}}% lit",
    southern:
      "Shown as it looks from the Southern Hemisphere, upside down compared with the northern view.",
  },
  facts: {
    illumination: "Illuminated",
    distance: "Distance from Earth",
    kilometers: "{{distance}} km",
    moonrise: "Moonrise tonight",
    moonset: "Moonset tonight",
    none: "Not tonight",
  },
  calendar: {
    title: "Moon phases in {{month}}",
    note: "Each Moon is drawn as it looks at 9 pm in {{city}}. New moon, first quarter, full moon and last quarter also show their local time.",
    navigation: "Change month",
    previous: "Previous",
    current: "This month",
    next: "Next",
    jump: "Jump to",
    submit: "Go",
    day: "{{phase}}, {{percent}}% lit",
    quarterDay: "{{percent}}% lit",
  },
  quarters: {
    title: "Upcoming new and full moons",
    note: "Includes first and last quarters, in {{city}} local time.",
    phase: "Phase",
    date: "Date",
    time: "Time",
  },
  faq: {
    title: "Common questions",
    phases: {
      question: "Why does the Moon have phases?",
      answer:
        "The Moon has phases because it orbits Earth, so the amount of its sunlit side that we can see keeps changing. The Moon gives off no light of its own, but half of it is always lit by the Sun. When the Moon is in the same direction as the Sun, the lit half faces away from us and we have a new moon; when it is in the opposite direction, the whole lit half faces us and we have a full moon. Going from one new moon to the next takes about 29.5 days on average. Earth's shadow has nothing to do with the phases; when the Moon enters that shadow, it is a lunar eclipse.",
    },
    eclipses: {
      question: "Why isn't there a lunar eclipse at every full moon?",
      answer:
        "There isn't a lunar eclipse at every full moon because the Moon's orbit is tilted by about 5° relative to Earth's, so the Moon passes above or below Earth's shadow at most full moons. It only enters the shadow when a full moon happens near the points where the two orbital planes cross, which is about every six months. To find the next one you can see, check the <eclipses>solar and lunar eclipse dates</eclipses>.",
    },
    quarters: {
      question: "How do you tell a first quarter moon from a last quarter moon?",
      answer:
        "The easiest way to tell a first quarter moon from a last quarter moon is by the time: a first quarter moon is high in the sky around sunset and sets around midnight, while a last quarter moon rises around midnight and is high around sunrise. The shape depends on your hemisphere. Facing south in the Northern Hemisphere, the right half is lit at first quarter and the left half at last quarter; facing north in the Southern Hemisphere, it is the other way around.",
    },
  },
} satisfies typeof zhTW;
