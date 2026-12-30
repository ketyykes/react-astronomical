import type zhTW from "../zh-TW/mars-missions.server";

export default {
  "mars-3": {
    name: "Mars 3",
    place: "Terra Sirenum",
    summary: "The first soft landing on Mars, in the middle of a planet-wide dust storm.",
    status:
      "It went silent less than two minutes after landing, having sent only part of an image with nothing recognizable in it. Nobody knows why.",
  },
  "viking-1": {
    name: "Viking 1",
    place: "Chryse Planitia",
    summary:
      "The first lander to work on Mars for the long haul. It sent the first clear photos from the ground and ran experiments to look for life.",
    status:
      "It worked for more than six years, until a faulty command cut contact in November 1982.",
  },
  "viking-2": {
    name: "Viking 2",
    place: "Utopia Planitia",
    summary:
      "Like Viking 1, it analyzed the soil and looked for life. It also photographed winter frost on the ground.",
    status: "The mission ended in April 1980 when its batteries failed.",
  },
  pathfinder: {
    name: "Mars Pathfinder",
    place: "Ares Vallis",
    summary:
      "The first Mars landing on airbags. It released Sojourner, the first rover to drive on Mars.",
    status: "It last sent data on September 27, 1997.",
  },
  "beagle-2": {
    name: "Beagle 2",
    place: "Isidis Planitia",
    summary: "A British-led lander sent to look for signs of life. It never sent a signal.",
    status:
      "Orbiter images finally showed it in 2015: it had landed safely, but not all of its solar panels had opened, leaving the antenna covered.",
  },
  spirit: {
    name: "Spirit",
    place: "Gusev crater",
    summary:
      "Planned for three months, it worked for more than six years, drove 7.7 km and found silica that was probably left by ancient hot springs or steam vents.",
    status: "It got stuck in soft sand in 2009. Last contact was on March 22, 2010.",
  },
  opportunity: {
    name: "Opportunity",
    place: "Meridiani Planum",
    summary:
      "Planned for three months, it worked for almost 15 years, drove 45.16 km and found evidence that liquid water once stood here.",
    status:
      "A planet-wide dust storm cut off its solar power in June 2018, and it was never heard from again.",
  },
  phoenix: {
    name: "Phoenix",
    place: "Northern polar plains",
    summary:
      "Landed farther north than any mission before it and dug up water ice just below the surface.",
    status: "It went silent in November 2008 as winter sunlight faded.",
  },
  curiosity: {
    name: "Curiosity",
    place: "Gale crater",
    summary:
      "Showed that Gale crater once had conditions microbes could live in. It then set out to climb Mount Sharp in the middle of the crater.",
    status:
      "Still working as of December 2026. On December 23, 2026 it passed Opportunity as the longest-operating spacecraft on another planet.",
  },
  insight: {
    name: "InSight",
    place: "Elysium Planitia",
    summary:
      "The first mission to place a seismometer directly on the Martian ground. It recorded more than 1,000 quakes, which revealed what the planet is like inside.",
    status: "Dust built up on its solar panels, and contact was lost in December 2022.",
  },
  perseverance: {
    name: "Perseverance",
    place: "Jezero crater",
    summary:
      "Looks for signs of ancient life around an old river delta and collects rock samples. Its helicopter, Ingenuity, made the first powered flight on Mars.",
    status:
      "Still working as of December 2026. In October 2026 it drove past Opportunity's distance record of 45.16 km.",
  },
  zhurong: {
    name: "Zhurong",
    place: "Utopia Planitia",
    summary:
      "The rover carried by Tianwen-1, China's first Mars landing. Planned for three months, it worked for about a year and drove 1.9 km.",
    status:
      "It went into hibernation for the winter in May 2022 and, coated in dust, never woke up.",
  },
} satisfies typeof zhTW;
