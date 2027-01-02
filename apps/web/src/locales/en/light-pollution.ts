import type lightPollution from "../zh-TW/light-pollution";

export default {
  title: "How many more stars you see outside the city",
  answer:
    "Under the same sky, you can see only about {{city}} stars from a city center. Deep in the mountains, with very little light pollution, you can see about {{mountain}}, and the Milky Way appears.",
  still: "The same sky, from left to right: city, suburb, small town and remote mountains.",
  stars: "About {{stars}} stars",
  faintest: "Faintest star visible: magnitude {{faintest}}",
  levels: {
    city: { name: "City", milkyWay: "No Milky Way, only the Moon, planets and brighter stars." },
    suburb: {
      name: "Suburb",
      milkyWay: "The whole sky is light gray and the Milky Way is almost invisible.",
    },
    town: {
      name: "Town",
      milkyWay: "The Milky Way is faint overhead and disappears near the horizon.",
    },
    mountain: {
      name: "Mountains",
      milkyWay: "The Milky Way is clear, with visible light and dark structure.",
    },
  },
  near: "Close to: {{place}}",
  play: "Play",
  pause: "Pause",
  slider: "Light pollution, from most to least",
  note: "The example is the view south from central Taiwan at 10:30 p.m. around the new moon in early July. The four places are our examples of classes 9, 7, 5 and 3 on the <bortle>Bortle scale</bortle>, and their names differ from the ones on the scale. Star counts are computed from a <catalog>star catalog</catalog>, include only stars above the horizon at that moment, and account for dimming by the atmosphere. They assume clear skies and good, dark-adapted eyes, so most people will see fewer. The buildings, mountains and sky brightness are illustrative, and the Moon and planets are left out. The Milky Way comes from <nasa>NASA's star maps</nasa> and is drawn brighter and more colorful than it looks to the eye.",
} satisfies typeof lightPollution;
