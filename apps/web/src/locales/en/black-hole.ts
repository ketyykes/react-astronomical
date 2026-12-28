import type zhTW from "../zh-TW/black-hole";

export default {
  meta: {
    title: "What is a black hole? See a simulated one from any angle",
    description:
      "A black hole is an object whose gravity is so strong that not even light can escape. Drag a view calculated with general relativity to see how gravity bends the light of the accretion disk above and below it, and why one side looks brighter.",
  },
  name: "Black hole",
  title: "Black holes: where not even light escapes",
  definition:
    "A black hole is an object whose gravity is so strong that not even light can escape. One can form when a very massive star collapses at the end of its life. Most large galaxies also have a supermassive black hole at the center, with millions to billions of times the mass of the Sun.",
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
      top: "directly above the disk",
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
        "The inner disk orbits at half the speed of light. Because of the Doppler effect, the left side, which is moving toward you, looks brighter, and the right side, which is moving away, looks dimmer.",
    },
    pause: "Pause rotation",
    play: "Play rotation",
    scene: {
      low: "The disk is actually flat. The arch above the shadow is light from behind the black hole, bent over the top by gravity before it reaches you. The thin arc below forms in the same way.",
      high: "From higher up, the arch at the back joins the disk in front to form a full loop. The thin bright ring hugging the shadow is light that traveled around the black hole first.",
      top: "Seen from almost straight above, the disk is a complete ring. The shadow in the middle is larger than the black hole itself, because light that passes too close is also pulled in. The higher you go, the more evenly lit the two sides look.",
    },
  },
} satisfies typeof zhTW;
