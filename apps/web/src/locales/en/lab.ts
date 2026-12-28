import type zhTW from "../zh-TW/lab";

export default {
  meta: {
    title: "Lab: wormholes, time dilation and your birthday sky",
    description:
      "Use real physics to explore what you can't experience yourself: what the sky looks like in front of a wormhole, how much time slows down near light speed or close to a black hole, and what was in the sky the night you were born.",
  },
  title: "Lab",
  intro:
    "Some things you can't experience for yourself, but you can calculate them. The images and numbers here all come from physics and astronomical data.",
  experiments: {
    wormhole: {
      name: "Wormhole",
      description:
        "What would the sky look like in front of a wormhole? Nobody has ever found one, but we can calculate how it would look.",
    },
    "time-dilation": {
      name: "Time dilation",
      description:
        "The faster you fly, or the closer you get to a black hole, the slower your time runs. Change the conditions and see how much.",
    },
    birthday: {
      name: "Birthday sky",
      description:
        "What was in the sky the night you were born? See how old you are on Mars, and which star's light is about your age.",
    },
  },
} satisfies typeof zhTW;
