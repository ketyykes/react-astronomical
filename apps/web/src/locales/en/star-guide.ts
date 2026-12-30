import type zhTW from "../zh-TW/star-guide";

export default {
  patterns: {
    title: "Start with the big triangles",
    note: "Times and directions are for {{city}} {{night}} and months are for 9 pm, not counting clouds. The triangles are made of bright stars; those of the Great Square are fainter.",
    stars: "Its stars",
    tonight: "Best at {{time}}, {{direction}}, about {{altitude}}° up.",
    tonightOverhead: "Best at {{time}}, almost overhead.",
    later: "Not visible {{night}}. The next good month is {{month}}.",
    hidden: "The whole pattern is never visible from {{city}}.",
    names: {
      "winter-triangle": "Winter Triangle",
      "spring-triangle": "Spring Triangle",
      "summer-triangle": "Summer Triangle",
      "autumn-square": "Great Square of Pegasus",
    },
    about:
      "These are not constellations but <nasa>asterisms</nasa>, patterns joining bright stars from several constellations. The seasons are for the Northern Hemisphere and are reversed in the south. The Spring Triangle has two versions: some people use Regulus instead of Denebola.",
  },
  objects: {
    title: "What to see in {{name}}",
    note: "Most nebulae, clusters and galaxies are faint, so go somewhere without light pollution or moonlight. Through a telescope most look gray, not colorful as in photos.",
    distance: "About {{distance}} light-years away.",
    source: "NASA’s page",
    view: {
      eye: "Visible to the eye from a dark place.",
      binoculars: "Best with binoculars.",
      telescope: "You need a telescope.",
    },
    tonight: {
      title: "Which nebulae and clusters can I see {{night}}?",
      note: "Nebulae, clusters and galaxies that climb above 30° in {{city}} {{night}}, easiest first: up to two each for the eye, binoculars and a telescope. Most are faint, so go somewhere without light pollution or moonlight.",
      highest: "Highest at {{time}}, {{direction}}, about {{altitude}}° up.",
      highestOverhead: "Highest at {{time}}, almost overhead.",
    },
    items: {
      "andromeda-galaxy": {
        name: "Andromeda Galaxy (M31)",
        text: "One of the most distant things you can see without a telescope, a small patch of haze from a dark place.",
      },
      "orion-nebula": {
        name: "Orion Nebula (M42)",
        text: "Just below Orion’s Belt, where new stars are being born.",
      },
      pleiades: {
        name: "Pleiades (M45, the Seven Sisters)",
        text: "Like a very small dipper, sometimes visible even from a city without too much light pollution.",
      },
      beehive: {
        name: "Beehive Cluster (M44)",
        text: "A blur of light to the eye that breaks up into about twenty stars in binoculars.",
      },
      "double-cluster": {
        name: "Double Cluster (NGC 869 and 884)",
        text: "Two clusters side by side; binoculars split the pair.",
      },
      "ptolemy-cluster": {
        name: "Ptolemy’s Cluster (M7)",
        text: "Right next to the scorpion’s tail, and even better in binoculars.",
      },
      "omega-centauri": {
        name: "Omega Centauri (NGC 5139)",
        text: "The brightest globular cluster in the sky, looking like a fuzzy star.",
      },
      "carina-nebula": {
        name: "Carina Nebula (NGC 3372)",
        text: "Larger than the Orion Nebula and easy to see from the Southern Hemisphere.",
      },
      "jewel-box": {
        name: "Jewel Box (NGC 4755)",
        text: "A single star to the eye; binoculars show several of its members.",
      },
      "47-tucanae": {
        name: "47 Tucanae (NGC 104)",
        text: "The second-brightest globular cluster in the sky, next to the Small Magellanic Cloud.",
      },
      "tarantula-nebula": {
        name: "Tarantula Nebula (NGC 2070)",
        text: "A nebula in the Large Magellanic Cloud, which is another galaxy.",
      },
      "hercules-cluster": {
        name: "Hercules Cluster (M13)",
        text: "One of the brightest globular clusters for the Northern Hemisphere, a ball of more than 100,000 stars.",
      },
      "lagoon-nebula": {
        name: "Lagoon Nebula (M8)",
        text: "Beside the brightest part of the Milky Way, just visible to the eye from a dark place.",
      },
      m22: {
        name: "Sagittarius Cluster (M22)",
        text: "Not far from the lid of the Teapot, one of the first globular clusters ever discovered.",
      },
      "wild-duck": {
        name: "Wild Duck Cluster (M11)",
        text: "A small triangular patch of light in binoculars.",
      },
      m35: {
        name: "Gemini cluster (M35)",
        text: "At the feet of the Twins, a fuzzy patch to the eye from a very dark place.",
      },
      "bodes-galaxy": {
        name: "Bode’s Galaxy (M81)",
        text: "A faint patch of light in binoculars, with another galaxy, M82, beside it.",
      },
      m4: {
        name: "Scorpius globular cluster (M4)",
        text: "Right beside the red star Antares, so it is easy to find.",
      },
      "dumbbell-nebula": {
        name: "Dumbbell Nebula (M27)",
        text: "Gas thrown off by a Sun-like star at the end of its life.",
      },
      "ring-nebula": {
        name: "Ring Nebula (M57)",
        text: "Also gas thrown off by a star; a medium-sized telescope shows it as a small ring.",
      },
      "whirlpool-galaxy": {
        name: "Whirlpool Galaxy (M51)",
        text: "A spiral galaxy seen face-on, near the end of the Big Dipper’s handle.",
      },
      "sombrero-galaxy": {
        name: "Sombrero Galaxy (M104)",
        text: "A galaxy seen almost from the side, with a dark lane of dust across the middle.",
      },
    },
  },
} satisfies typeof zhTW;
