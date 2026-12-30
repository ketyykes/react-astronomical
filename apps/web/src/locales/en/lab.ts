import type zhTW from "../zh-TW/lab";

export default {
  meta: {
    title:
      "Lab: black holes, wormholes, time dilation, gravity, cosmic sizes and your birthday sky",
    description:
      "Use real physics to explore what you can't experience yourself: what happens if you fall into a black hole, what the sky looks like in front of a wormhole, how much time slows down near light speed or close to a black hole, what you would weigh on the Moon or Jupiter, how big everything is from people to the universe, and what was in the sky the night you were born.",
  },
  title: "Lab",
  intro:
    "Some things you can't experience for yourself, but you can calculate them. The images and numbers here all come from physics and astronomical data.",
  adjacent: {
    label: "Other experiments",
    previous: "Previous experiment",
    next: "Next experiment",
  },
  experiments: {
    "black-hole": {
      name: "Black hole",
      description:
        "Gravity so strong that not even light can escape. See one from any angle, then pick a black hole and find out what falling in would do to you.",
    },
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
    gravity: {
      name: "Planet gravity",
      description:
        "What would a scale read on the Moon or Jupiter? Then have everyone jump at once and see who goes highest and who lands last.",
    },
    scale: {
      name: "Size of the universe",
      description:
        "Start with a person and zoom out past Earth, the Sun and the Milky Way to see how much bigger each thing is.",
    },
    birthday: {
      name: "Birthday sky",
      description:
        "What was in the sky the night you were born? See how old you are on Mars, and which star's light is about your age.",
    },
  },
} satisfies typeof zhTW;
