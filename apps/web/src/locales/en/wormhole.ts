import type zhTW from "../zh-TW/wormhole";

export default {
  meta: {
    title: "What is a wormhole, and do they exist? See a simulated view",
    description:
      "A wormhole is a tunnel through spacetime that connects two different places. Relativity allows them, but there is no observational evidence that they exist. See one calculated with general relativity, and learn whether you could travel through it and how it differs from a black hole.",
  },
  name: "Wormhole",
  title: "If you came across a wormhole",
  definition:
    "A wormhole is a tunnel through spacetime that connects two different places. They can be extremely far apart, or even in different universes. General relativity allows wormholes, but there is no observational evidence that they exist.",
  intro:
    "The view below is not a photo. It was drawn by using general relativity to calculate how light bends near a wormhole.",
  view: {
    alt: "Simulated view of a wormhole: a round mouth in the middle of a dark blue starry sky shows an orange-red nebula on the other side, while starlight and the Milky Way bend into arcs around it",
    caption:
      "This is a simulation, not a photo. The throat is the wormhole's narrowest point, and distances are measured in throat radii.",
    label: "Live view of the wormhole",
    hint: "Drag the view or press the arrow keys to look around.",
    side: "Location",
    sides: { near: "This side", throat: "Throat", far: "The other side" },
    distance: "Distance to the throat",
    radii: "{{value}} throat radii",
    mouth: "Mouth looks",
    width: "{{degrees}}° wide",
    slider: "Distance from the wormhole",
    value: {
      near: "on this side, {{distance}} from the throat",
      throat: "at the throat",
      far: "on the other side, {{distance}} from the throat",
    },
    face: "Face the wormhole",
    travel: "Travel through",
    travelBack: "Travel back",
    pause: "Pause",
    resume: "Resume",
    scene: {
      near: "You are still under the blue stars of this side. The orange-red nebula inside the mouth is on the other side.",
      throat:
        "You are at the throat. The orange-red nebula of the other side is ahead, the blue stars of this side are behind you, and each fills half of the view.",
      far: "You are now on the other side, surrounded by the orange-red nebula. The blue stars you came from are now shrunk inside the mouth.",
    },
  },
  guide: {
    title: "What you are seeing",
    mouth: {
      name: "The circle in the middle is the mouth",
      description:
        "A wormhole's mouth is a sphere, so it looks round from every direction. Inside the circle is the entire sky on the other side, shrunk to fit.",
    },
    rim: {
      name: "Around the mouth is the sky on this side",
      description:
        "Light travels around the wormhole before it reaches you, so even the stars behind you are squeezed into this band.",
    },
    ring: {
      name: "Stretched stars form an Einstein ring",
      description:
        "Farther out, stars are stretched into thin arcs. Light from a star directly behind the wormhole comes around from every side and becomes a full ring.",
    },
  },
  status: {
    title: "What is confirmed and what is assumed",
    confirmed: {
      title: "Confirmed",
      lensing:
        "Gravity bends light. Astronomers already use this effect, <lens>gravitational lensing</lens>, to look for black holes they can't see.",
      blackHoles: "Black holes exist. There is one at the center of the Milky Way.",
      solutions:
        "The equations of general relativity have wormhole solutions. That is a mathematical result. It does not mean the universe contains any.",
    },
    assumed: {
      title: "Still assumed",
      existence: "There are wormholes in the universe.",
      matter:
        "There is enough “exotic matter” to hold one open. Unlike ordinary matter, it has negative energy density.",
      stability: "A wormhole can last long enough for a person or a spacecraft to pass through.",
    },
  },
  faq: {
    title: "Common questions",
    exist: {
      question: "Do wormholes exist?",
      answer:
        "There is <evidence>no observational evidence</evidence> that wormholes exist. General relativity allows them, but a solution to the equations does not have to exist in the real universe. Astronomers have <search>proposed several ways to look for them</search>, such as watching how a star's light changes when a wormhole passes in front of it. None has been found so far, though they can't be completely ruled out.",
    },
    travel: {
      question: "Could a person travel through a wormhole?",
      answer:
        "Based on what we know today, probably not. With nothing to hold it open, a wormhole would <pinch>pinch off too quickly for anything to get through</pinch>. Holding it open takes exotic matter at the throat. Physics allows small amounts of negative energy, but there seem to be strict limits on how much can be gathered and for how long, probably too little to keep a wormhole open for a spacecraft.",
    },
    blackHole: {
      question: "How is a wormhole different from a black hole?",
      answer:
        "A black hole has an <horizon>event horizon</horizon>, and nothing that crosses it can get out. A traversable wormhole <traversable>has no horizon</traversable>, so in theory you could pass through in either direction. They would look different, too: the middle of a black hole is dark, while the middle of a wormhole shows the sky on the other side. There is also observational evidence for black holes but not for wormholes, and black holes <shortcut>are not shortcuts to somewhere else</shortcut>.",
    },
    time: {
      question: "Could a wormhole take you back in time?",
      answer:
        "Nobody knows, and there is no evidence that it can be done. In 1988 Kip Thorne and colleagues found that if a wormhole could be crossed, moving one mouth back and forth at high speed would use time dilation to <machine>make a time machine in theory</machine>, though it could never go back to before the machine was made. In 1992 Stephen Hawking proposed that <protection>the laws of physics prevent time machines</protection>. That conjecture has not been proved.",
    },
    computed: {
      question: "How was this image calculated?",
      answer:
        "This image uses the <metric>Ellis wormhole</metric>, a simple model of a traversable wormhole published in 1973. The program traces light backward from your eye in every direction, works out which part of which sky it ends up in, and draws the color found there. The model <exotic>needs exotic matter with negative energy density</exotic>, so it is not expected to occur in nature. The skies on both sides are computer generated and are not real star maps.",
    },
    interstellar: {
      question: "Was the wormhole in Interstellar really calculated this way?",
      answer:
        "The outside of the wormhole in the film really was calculated by tracing light with general relativity. The visual effects team and physicist Kip Thorne <paper>described the method in a 2015 paper</paper>. Instead of the Ellis wormhole used on this page, they designed a similar model with an adjustable shape, and the director chose the version seen in the film. The trip through the wormhole added many artistic effects and is not a pure simulation.",
    },
  },
} satisfies typeof zhTW;
