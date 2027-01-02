import type zhTW from "../zh-TW/scale";

export default {
  meta: {
    title: "How big is the universe? A size comparison, from people to galaxies",
    description:
      "A size comparison of 26 things on one scale: a person, a skyscraper, Earth, Jupiter, the Sun, Betelgeuse, the Milky Way and the observable universe, about 93 billion light-years across. Then shrink Earth to a marble and see how big and how far away the Sun would be.",
  },
  name: "Size of the universe",
  title: "How big is the universe?",
  answer:
    "The part of the universe we can see is about 93 billion light-years across. Start with a person and keep making the view ten times wider, and it takes about 27 steps to get there.",
  intro:
    "Everything in the picture is drawn to the same scale. Zoom out and watch whatever filled the frame shrink to a dot.",
  units: {
    millimeters: "{{value}} mm",
    centimeters: "{{value}} cm",
    meters: "{{value}} m",
    kilometers: "{{value}} km",
    lightYears: "{{value}} light-years",
    nanoseconds: "{{value}} nanoseconds",
    microseconds: "{{value}} microseconds",
    milliseconds: "{{value}} milliseconds",
    seconds: "{{value}} seconds",
    minutes: "{{value}} minutes",
    hours: "{{value}} hours",
    days: "{{value}} days",
    years: "{{value}} years",
  },
  explorer: {
    title: "Size comparison",
    chart: "Size comparison, now showing: {{name}}",
    frame: "Frame width: {{length}}",
    slider: "Zoom",
    value: "{{name}}, {{size}}",
    smaller: "Smaller",
    larger: "Larger",
    size: "Size",
    ratio: "vs. {{name}}",
    ratioValue: "{{ratio}} times",
    noPrevious: "vs. the previous one",
    first: "Start here",
    light: "Time at light speed",
    hint: "Drag the slider or click anything in the picture. You can also hold Ctrl (⌘ on a Mac) and scroll, or pinch with two fingers.",
    noscript:
      "This is a still picture of: {{name}}. Turn on JavaScript to zoom, or pick a name from the list below.",
  },
  images: {
    note: "Sizes and gaps are to scale. Taiwan and the nebulas are photographs, the Large Magellanic Cloud is a near-infrared image, and the pink jets of Hercules A come from radio images. The surfaces of the Moon, Earth, Jupiter, and the Sun also come from images, and the Milky Way is an artist's view based on observations. The planets orbit at their true relative speeds, but they and the Sun at the center of their orbits are enlarged. Everything else, including the background stars, glows, outlines, and spin rates, is illustrative.",
    credits:
      "Image credits: <taiwan>Taiwan</taiwan> NASA Blue Marble; <moon>Moon</moon> NASA Scientific Visualization Studio; <planets>Earth, Jupiter, and the Sun</planets> Solar System Scope; <orion>Orion Nebula</orion> ESO/G. Beccari; <tarantula>Tarantula Nebula</tarantula> ESO/R. Fosbury (ST-ECF); <magellanic>Large Magellanic Cloud</magellanic> ESO/VMC Survey; <barnard>Barnard 68</barnard> ESO; <milkyWay>Milky Way</milkyWay> NASA/JPL-Caltech/ESO/R. Hurt; <hercules>Hercules A</hercules> NASA, ESA, S. Baum and C. O'Dea (RIT), R. Perley and W. Cotton (NRAO/AUI/NSF), and the Hubble Heritage Team (STScI/AURA). Images from Solar System Scope, ESO, and ESA/Hubble are used under <license>CC BY 4.0</license>; they have been cropped, rotated, resized, and adjusted in brightness.",
  },
  list: {
    title: "From small to large",
    note: "Pick a name to move the picture there. Nebulas and galaxies have no sharp edge, so their sizes are approximate. Light times ignore the expansion of the universe.",
    ratio: "{{ratio}} × {{name}}",
    light: "Time at light speed: {{time}}",
    reference: "Source",
  },
  objects: {
    human: {
      name: "Person",
      measure: "Height of an adult, 5 ft 7 in",
      comparison:
        "You are here. Each stop from now on is anywhere from two to several dozen times bigger.",
    },
    "blue-whale": {
      name: "Blue whale",
      measure: "Longest reliably measured, 98 ft",
      comparison: "The heaviest animal alive today.",
    },
    "taipei-101": {
      name: "Taipei 101",
      measure: "Height to the tip, 1,667 ft",
      comparison: "The tallest building in the world when it was finished in 2004.",
    },
    everest: {
      name: "Mount Everest",
      measure: "Height above sea level, 29,032 ft",
      comparison: "If Earth were a marble, Everest would be 0.01 mm high.",
    },
    "neutron-star": {
      name: "Neutron star",
      measure: "Diameter, 12 miles",
      comparison: "No bigger than a city, but heavier than the Sun.",
    },
    taiwan: {
      name: "Taiwan",
      measure: "Length of the main island, 245 miles",
      comparison:
        "Stand the island on end and its tip would reach about as high as the International Space Station flies.",
    },
    moon: {
      name: "Moon",
      measure: "Diameter, 2,159 miles",
      comparison: "It looks close, but about 30 Earths would fit in the gap between us.",
    },
    earth: {
      name: "Earth",
      measure: "Diameter at the equator, 7,926 miles",
      comparison: "Light could go around it seven and a half times in one second.",
    },
    jupiter: {
      name: "Jupiter",
      measure: "Diameter at the equator, 88,846 miles",
      comparison: "The other seven planets together have only about two-thirds of its volume.",
    },
    sun: {
      name: "Sun",
      measure: "Diameter, 865,000 miles",
      comparison:
        "109 times as wide as Earth. Put Earth at its center and the Moon's whole orbit would still be inside the Sun.",
    },
    arcturus: {
      name: "Arcturus",
      measure: "Diameter",
      comparison:
        "A bright orange star of spring evenings. In the Sun's place, it would reach a third of the way to Mercury's orbit.",
    },
    betelgeuse: {
      name: "Betelgeuse",
      measure: "Diameter; estimates vary widely",
      comparison:
        "The red star at Orion's shoulder. In the Sun's place, it would swallow Earth and Mars.",
    },
    "neptune-orbit": {
      name: "Neptune's orbit",
      measure: "Diameter of the orbit",
      comparison:
        "All eight planets are inside this circle. Sunlight takes 4 hours to reach Neptune.",
    },
    "black-hole": {
      name: "Holmberg 15A black hole",
      measure: "Diameter of the event horizon",
      comparison: "One of the most massive black holes known, equal to 40 billion Suns.",
    },
    "dark-cloud": {
      name: "Barnard 68",
      measure: "Diameter of this dark cloud",
      comparison:
        "It looks like a hole in the stars, but it is a cloud of gas and dust blocking the view.",
    },
    "oort-cloud": {
      name: "Oort Cloud",
      measure: "Outer diameter, NASA's upper estimate",
      comparison:
        "A shell of icy bodies thought to surround the solar system, about 3.2 light-years wide. Voyager 1 needs about 30,000 years to get out of it.",
    },
    "orion-nebula": {
      name: "Orion Nebula",
      measure: "Diameter",
      comparison:
        "New stars are forming here. You can see it without a telescope, just below Orion's belt.",
    },
    "hercules-cluster": {
      name: "Hercules Globular Cluster (M13)",
      measure: "Diameter",
      comparison: "Hundreds of thousands of stars in one ball. Binoculars are enough to spot it.",
    },
    "tarantula-nebula": {
      name: "Tarantula Nebula",
      measure: "Diameter",
      comparison: "If it were as close as the Orion Nebula, its light would cast shadows at night.",
    },
    "large-magellanic-cloud": {
      name: "Large Magellanic Cloud",
      measure: "Diameter of the bright part",
      comparison:
        "A small galaxy that orbits ours. To the naked eye in the far south, it looks about 20 Moons wide.",
    },
    "milky-way": {
      name: "Milky Way",
      measure: "Diameter of the disk",
      comparison:
        "Shrink our galaxy to the length of Taiwan and Neptune's orbit would be 4 mm wide.",
    },
    "hercules-a": {
      name: "Jets of Hercules A",
      measure: "Distance from end to end",
      comparison:
        "Shot out by the black hole at the galaxy's center. Only radio telescopes can see them.",
    },
    "local-group": {
      name: "Local Group",
      measure: "Diameter",
      comparison: "Home to the Milky Way, the Andromeda Galaxy and dozens of smaller galaxies.",
    },
    "local-supercluster": {
      name: "Local Supercluster",
      measure: "Diameter",
      comparison: "Made of many groups and clusters of galaxies. We are near one edge.",
    },
    "sloan-great-wall": {
      name: "Sloan Great Wall",
      measure: "Length",
      comparison:
        "A long wall of galaxies. When it was announced in 2003, it was the largest structure ever seen.",
    },
    "observable-universe": {
      name: "Observable universe",
      measure: "Diameter",
      comparison:
        "This is as far as we can see. The 93 billion years leaves out the expansion of the universe: in reality, light could never cross it.",
    },
  },
  shrunk: {
    title: "Shrink the Earth",
    note: "If Earth were a ball in your hand, how big would everything else be, and how far away?",
    label: "Make Earth a",
    models: { marble: "Marble", baseball: "Baseball", basketball: "Basketball" },
    basis: "With Earth as a {{model}} {{size}} across:",
    neighbors: {
      moon: "Moon",
      sun: "Sun",
      jupiter: "Jupiter",
      neptune: "Neptune",
      proxima: "Proxima Centauri",
    },
    distance: { earth: "{{distance}} from Earth", sun: "{{distance}} from the Sun" },
    caption:
      "Distances are averages. Proxima Centauri is the nearest star to the Sun; its <proxima>size and distance</proxima> come from Wikipedia, and the rest from <nasa>NASA</nasa>. <marble>Marbles</marble> come in many sizes, and 1.6 cm is used here. <baseball>Baseball</baseball> and <basketball>basketball</basketball> sizes come from their official circumferences.",
  },
  faq: {
    title: "FAQ",
    size: {
      question:
        "The universe is 13.8 billion years old, so why is it more than 13.8 billion light-years wide?",
      answer:
        "Because the universe kept expanding while the light was on its way. Light that set out <age>about 13.8 billion years ago</age> is only reaching us today, but the place it left has since been carried much farther off and is now <radius>about 46.5 billion light-years away</radius>. We can see that far in every direction, which makes 93 billion light-years across.",
    },
    edge: {
      question: "Does the universe have an edge?",
      answer:
        "No edge has ever been found, and <finite>nobody knows whether the universe is finite or infinite</finite>. The edge of the observable universe is not a wall, only the point beyond which light has not reached us yet. NASA scientists compare it to <balloon>the surface of a balloon</balloon>: it grows as you blow it up, but there is no edge anywhere on it.",
    },
    star: {
      question: "What is the largest star?",
      answer:
        "There is no agreed answer. A frequent candidate is Stephenson 2 DFK 1, with <stephenson>estimates from 1,840 to 2,150 times the width of the Sun</stephenson>. WOH G64 in the Large Magellanic Cloud is another, with estimates from <wohLow>about 1,500</wohLow> to <woh>about 2,000 times</woh>. Stars like these are so far away, and their outer layers so thin, that they are hard to measure.",
    },
    unit: {
      question: "What is a light-year?",
      answer:
        "A light-year is a distance, not a time. It is how far light travels in one year, <nasa>about 9.46 trillion km (5.88 trillion miles)</nasa>. At 300,000 km (186,000 miles) per second, light gets from the Sun to Earth in just over 8 minutes, but needs more than 4 years to reach the nearest star.",
    },
  },
} satisfies typeof zhTW;
