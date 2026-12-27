import type zhTW from "../zh-TW/lab";

export default {
  meta: {
    title: "Lab: interactive experiments with wormholes and time dilation",
    description:
      "Use real physics to explore what you can't experience yourself: what the sky looks like in front of a wormhole, and how much time slows down near light speed or close to a black hole.",
  },
  title: "Lab",
  intro:
    "Some things you can't experience for yourself, but you can calculate them. The images and numbers here all come from general and special relativity.",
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
  },
} satisfies typeof zhTW;
