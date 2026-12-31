import type zhTW from "../zh-TW/black-hole";

export default {
  meta: {
    title: "What is a black hole? See a simulated one from any angle",
    description:
      "A black hole is an object whose gravity is so strong that not even light can escape. Drag a view calculated with general relativity to see how gravity bends the light of the accretion disk above and below it, and why one side looks brighter. Then pick a black hole and find out what happens if you fall in.",
  },
  name: "Black hole",
  title: "Black holes: where not even light escapes",
  definition:
    "A black hole is an object whose gravity is so strong that not even light can escape. One can form when a very massive star collapses at the end of its life. Most large galaxies also have a supermassive black hole at the center, with millions to tens of billions of times the mass of the Sun.",
  intro:
    "A black hole gives off no light of its own. The bright ring in the view is hot gas orbiting it, called an accretion disk. Gravity bends the disk's light as it passes the black hole, which creates the shape you see.",
  view: {
    alt: "Simulated view of a black hole: a round shadow in the middle with a thin bright ring around it, an orange-white accretion disk crossing in front, and light from behind the disk arching above and below the shadow, brighter on the left than on the right",
    caption:
      "This is a simulation, not a photo. The black hole shown here does not spin, and the disk's colors and brightness have been adjusted. Distances are in Schwarzschild radii, the distance from the center to the point of no return.",
    label: "Live view of the black hole",
    hint: "Drag the view or press the arrow keys to move around the black hole.",
    elevation: {
      label: "Viewing angle",
      value: "{{degrees}}° above the disk",
      top: "directly above",
      min: "Close to the disk",
      max: "Directly above",
    },
    distance: {
      label: "Distance from the black hole",
      value: "{{radii}} Schwarzschild radii",
      min: "Near",
      max: "Far",
    },
    doppler: {
      label: "Doppler effect",
      reason:
        "The inner disk orbits at half the speed of light. The Doppler effect brightens the left side, which is moving toward you, and dims the right side, which is moving away. From directly above, both sides look about the same.",
    },
    pause: "Pause rotation",
    play: "Play rotation",
    scene: {
      low: "The disk is actually flat. The arch above the shadow is light from behind the black hole, bent over the top by gravity before it reaches you. The thin arc below forms in the same way.",
      high: "From higher up, the arch at the back joins the disk in front to form a full loop. The thin bright ring hugging the shadow is light that traveled around the black hole first.",
      top: "Seen from almost straight above, the disk is a complete ring. The shadow in the middle is larger than the black hole itself, because light that passes too close is also pulled in.",
    },
  },
  fall: {
    title: "What happens if you fall into a black hole?",
    choose: "Choose a black hole",
    mass: "{{note}}, {{value}} times the Sun's mass",
    holes: {
      "ten-solar-masses": {
        name: "Typical stellar black hole",
        note: "Left by a collapsed star",
        action: "Fall into a black hole of 10 solar masses",
        description:
          "Massive stars leave black holes like this when they collapse. They range from <paper>a few to hundreds of times the Sun's mass</paper>; this example uses 10.",
      },
      gw150914: {
        name: "GW150914",
        note: "Source of the first gravitational waves detected",
        action: "Fall into the black hole left by GW150914",
        description:
          "In 2015, gravitational waves were detected for the first time, from two merging black holes. This is the black hole they formed, about {{lightYears}} light-years away. Its mass and distance come from <paper>the gravitational-wave data</paper>.",
      },
      "sagittarius-a": {
        name: "Sagittarius A*",
        note: "Center of the Milky Way",
        action: "Fall into Sagittarius A*",
        description:
          "The black hole at the center of the Milky Way, about {{lightYears}} light-years away. Its mass and distance were worked out by <paper>tracking the orbits of nearby stars</paper>.",
      },
      m87: {
        name: "M87*",
        note: "Subject of the first black hole image",
        action: "Fall into M87*",
        description:
          "The black hole at the center of the galaxy M87, about {{lightYears}} light-years away. Its mass and distance come from <paper>Event Horizon Telescope observations</paper>.",
      },
      "holmberg-15a": {
        name: "Holmberg 15A",
        note: "One of the most massive known",
        action: "Fall into the black hole at the center of the galaxy Holmberg 15A",
        description:
          "The black hole at the center of the galaxy Holmberg 15A, about {{lightYears}} light-years away. Its mass was worked out from <paper>the motion of stars at the galaxy's center</paper>.",
      },
    },
    answer: {
      torn: "{{action}} and you would be torn apart before reaching the horizon. About {{breakup}} from the center, gravity already pulls so much harder on your feet than on your head that your body can't hold together. Anything that did reach the horizon would hit the center within {{time}} of crossing it.",
      intact:
        "{{action}} and you would cross the horizon in one piece without feeling anything unusual, because the difference in gravity between your head and feet is {{tide}}. But there is no way back out. You would reach the center in {{time}} at most, torn apart before you got there.",
    },
    units: {
      kilometers: "{{value}} km",
      milliseconds: "{{value}} milliseconds",
      seconds: "{{value}} seconds",
      hours: "{{value}} hours",
      days: "{{value}} days",
    },
    size: {
      label: "Diameter of the horizon",
      taiwan: "{{ratio}} of the length of Taiwan",
      sun: "{{ratio}} times the diameter of the Sun",
      neptune: "{{ratio}} times the diameter of Neptune's orbit",
    },
    tide: {
      label: "Difference in gravity between head and feet at the horizon",
      strong: "{{value}} times Earth's gravity",
      weak: "{{value}} times weaker than Earth's gravity",
      note: "For someone 1.7 m tall, falling feet first.",
    },
    time: {
      label: "From the horizon to the center",
      value: "At most {{time}}",
      note: "By your own clock. Nothing you do can make it last longer.",
    },
    figure: {
      taiwan: "Drawn to scale. The solid circle is the horizon and the outline is Taiwan.",
      sun: "Drawn to scale. The solid circle is the horizon, the small dot in the middle is the Sun, and the dashed line is Mercury's orbit.",
      neptune:
        "Drawn to scale. The solid circle is the horizon and the dashed line is Neptune's orbit.",
    },
    note: "The horizon is the point of no return. These figures assume a black hole that does not spin, and leave out the heat and radiation of any gas around it. How much difference in gravity it takes to tear a body apart can only be <limit>roughly estimated</limit>; we use 100 times Earth's gravity.",
  },
  faq: {
    title: "Common questions",
    exist: {
      question: "Do black holes really exist?",
      answer:
        "Yes. The evidence includes gravitational waves, images, and the orbits of stars. In 2015, <ligo>LIGO detected gravitational waves from two merging black holes</ligo>. In 2019, <image>the Event Horizon Telescope released the first image of a black hole</image>, showing the shadow of M87*. Astronomers have also spent decades tracking stars at the center of the Milky Way, and found them orbiting something invisible with about 4 million times the Sun's mass. That discovery won the <nobel>2020 Nobel Prize in Physics</nobel>.",
    },
    noodle: {
      question: "Would a black hole really stretch you like a noodle?",
      answer:
        "Yes, and astronomers really do call it <noodle>spaghettification</noodle>. Gravity pulls much harder on the end of you that is closer to the black hole, so you are stretched lengthwise and squeezed from the sides. When it happens depends on size: a stellar black hole would <stellar>tear you apart before you reached the horizon</stellar>, while a supermassive one would only do so after you had crossed it, close to the center.",
    },
    outside: {
      question: "What would someone watching from outside see?",
      answer:
        "They would see you slow down until you <frozen>seemed to freeze just outside the horizon</frozen>, growing dimmer until you faded from view. That is because <dilation>time runs slower</dilation> closer to a black hole, and light takes longer and longer to get out. You would not stop at all. By your own clock you would pass straight through the horizon.",
    },
    nearest: {
      question: "Where is the closest black hole to Earth?",
      answer:
        "In December 2026, the European Space Agency announced <esa>Gaia BH21, about 650 light-years away and the closest one known at the time</esa>. The previous record holder was <cfa>Gaia BH1, about 1,600 light-years away</cfa>, announced in 2022. Later that month, <preprint>a preprint, a paper not yet reviewed by other experts, reported an even closer one, Gaia BH27, at about 420 light-years</preprint>. Each has about 9 or 10 times the Sun's mass and does not affect Earth, and each was found from the wobble of the star beside it. Many more are thought to be hiding in the Milky Way, so a closer one may still turn up.",
    },
    sun: {
      question: "Will the Sun become a black hole?",
      answer:
        "No. The Sun does not have enough mass. A star needs <mass>at least about 20 times the Sun's mass</mass> to collapse into a black hole. The Sun will shine for about another 5 billion years and end up as a <dwarf>white dwarf</dwarf>. Even if it were swapped for a black hole of the same mass, <orbit>the planets' orbits would not change</orbit>, though Earth would turn cold and dark.",
    },
    suck: {
      question: "Do black holes suck in everything?",
      answer:
        "No. Black holes are not cosmic vacuum cleaners. From far enough away, a black hole's gravity is <same>just like that of any other object with the same mass</same>, so stars and gas can keep orbiting it. Things only fall in if they get very close. The black hole at the center of the Milky Way is about 27,000 light-years away and <earth>will not pull in Earth</earth>.",
    },
    simplified: {
      question: "What has been simplified in this view?",
      answer:
        "The black hole shown here does not spin, the disk's colors and brightness have been adjusted, and the photon ring hugging the shadow has been made brighter. <spin>Real black holes all spin</spin>, and fast spin makes the shadow and rings slightly lopsided. A real disk gives off a lot of X-rays that eyes can't see, and its brightness varies too much to show any detail if drawn as it is. The photon ring is so thin that it would be hard to see without the boost. The stars in the background are computer generated, not a real star map. The bending of light is not simplified: it is calculated with general relativity, and you can compare it with <nasa>NASA's visualization</nasa>.",
    },
  },
} satisfies typeof zhTW;
