import type zhTW from "../zh-TW/moon-landings";

export default {
  meta: {
    title: "Moon landing sites: where every soft landing came down",
    description:
      "Turn a globe of the Moon to see every soft landing: the six Apollo missions, Chang'e, Chandrayaan-3, SLIM and the private landers, with dates, coordinates, what each one did and how it turned out. Plus: are the flags still there, and can a telescope show the landers?",
  },
  name: "Moon landing sites",
  title: "Moon landing sites",
  answer:
    "As of {{date}}, {{count}} missions have made soft landings on the Moon. {{crewed}} of them carried people, and {{tipped}} tipped over after touching down. The latest was {{latest}} on {{latestDate}}.",
  scope:
    "A soft landing means the spacecraft slowed down before touching the ground. Missions that simply crashed are not listed.",
  list: "Moon landings",
  stand: {
    title: "See the Earth from where {{mission}} landed",
    farTitle: "Look up from where {{mission}} landed",
    intro:
      "The Moon always keeps the same face toward the Earth. Seen from here, the Earth hangs at nearly the same spot in the sky and only its phase changes. The Sun still rises and sets, but slowly: one day lasts about 29.5 Earth days.",
    farIntro:
      "{{mission}} landed on the far side of the Moon. This side always faces away, so the Earth is never in the sky, and signals have to go through a relay satellite. The Sun still rises and sets, and one day lasts about 29.5 Earth days.",
    drawing: "Illustration: the Earth above the lunar surface, about {{percent}}% lit",
    emptyDrawing: "Illustration: the lunar surface under a black sky, with no Earth in view",
    still: "The Earth is enlarged in this picture.",
    label:
      "The lunar surface and sky from the landing site. Drag or use the arrow keys to look around",
    wide: "Look around",
    near: "See the Earth",
    play: "Play",
    pause: "Pause",
    slider: "One day on the Moon",
    earth: "Earth",
    sun: "Sun",
    time: "{{date}}, {{time}} (UTC)",
    earthAt: "The Earth is {{altitude}}° high in the {{direction}}, {{percent}}% lit.",
    earthOverhead: "The Earth is almost overhead, {{altitude}}° high and {{percent}}% lit.",
    earthBelow: "The Earth is just below the horizon right now.",
    sunUp: "The Sun is {{altitude}}° high in the {{direction}}.",
    sunOverhead: "The Sun is almost overhead, {{altitude}}° high.",
    sunDown: "The Sun is below the horizon, so it is night here.",
    note: "The directions, sizes and phases of the Earth, Sun and stars are calculated for the time shown. The Moon rocks slightly, so the Earth drifts a little in the sky, and near the south pole it sometimes slips below the horizon. From the Moon, the Earth looks 3.7 times as wide as the Moon looks to us. That is still small in a wide sky, so you can zoom in. The rocks and distant hills are illustrative, not the real terrain, and the heights do not account for hills. In reality the daytime surface is so bright that stars are hard to see, and ground lit by the Earth at night is far darker than in daylight; both are adjusted here so you can see them. Clouds on the Earth are not drawn.",
  },
  faq: {
    title: "Common questions",
    who: {
      question: "How many people have walked on the Moon, and which countries have landed there?",
      answer:
        "<walked>Twelve people have walked on the Moon</walked>, all of them on the six Apollo landings from 1969 to 1972. Counting robotic missions, as of the end of 2026, <nations>five countries have made soft landings: the Soviet Union, the United States, China, India and Japan</nations>. Private American companies have also landed a few times since 2024.",
    },
    nearSide: {
      question: "Why are most landing sites on the near side?",
      answer:
        "Because a lander on the near side can talk to Earth directly. The same side of the Moon always faces us, and from the far side there is <relay>no line of sight to Earth</relay>, so a relay satellite has to be in place first. As of the end of 2026, only Chang'e 4 and Chang'e 6 have landed there.",
    },
    flags: {
      question: "Are the Apollo flags still there?",
      answer:
        "Most of them are still standing. Images from the Lunar Reconnaissance Orbiter (LRO) show that five of the six flags are <lroc>upright and casting shadows</lroc>. The Apollo 11 flag was blown over by the engine when the astronauts took off. These results were published in 2012. After decades of ultraviolet light, the flags may well have faded.",
    },
    telescope: {
      question: "Can you see the lunar landers with a telescope?",
      answer:
        "No. What is left of each lander is a few meters across at most, and the smallest thing the Hubble Space Telescope can make out on the Moon is <hubble>about 80 meters wide</hubble>. A backyard telescope falls far shorter. The photos that do show the landers come from <lro>LRO, which orbits the Moon</lro>.",
    },
  },
  sources: {
    title: "Sources",
    missions:
      "Coordinates come from the <nssdc>NASA Space Science Data Coordinated Archive (NSSDCA)</nssdc>. Most were measured in LRO images. Those of Luna 9 and Luna 13 are the positions published at the time, not taken from LRO images. The mission list is current to {{date}}.",
    image:
      "The Moon image was made by <svs>NASA's Scientific Visualization Studio</svs> from LRO wide-angle camera data. It is in the public domain and has been scaled down here.",
    sunlight:
      "Day and night are worked out for the moment you opened the page, using data from <engine>Astronomy Engine</engine>. On the Moon, day and night each last about two weeks.",
    stars: "The Milky Way in the live view is <map>a NASA image built from star catalogs</map>.",
  },
} satisfies typeof zhTW;
