import type zhTW from "../zh-TW/time-dilation";

export default {
  meta: {
    title: "Time dilation calculator: near light speed or near a black hole",
    description:
      "Change your speed or your distance from a black hole and see how far your clock drifts from Earth's. Fly to Proxima Centauri at 90% of light speed and Earth ages 4.7 years while you age 2.1. Plus why GPS clocks are corrected by about 38 microseconds a day.",
  },
  name: "Time dilation",
  title: "Time can slow down",
  intro:
    "This is time dilation: the faster you fly, or the closer you get to gravity as strong as that of a <hole>black hole</hole>, the slower your time runs. Change the conditions and see how much.",
  units: {
    years_one: "{{value}} year",
    years_other: "{{value}} years",
    yearsLarge: "{{value}} years",
    days_one: "{{value}} day",
    days_other: "{{value}} days",
    hours_one: "{{value}} hour",
    hours_other: "{{value}} hours",
    minutes: "{{value}} min",
    seconds: "{{value}} sec",
    lightYears: "{{value}} light-years",
    lightYearsLarge: "{{value}} light-years",
    speed: "{{speed}} of light speed",
    radius: "{{radius}} Schwarzschild radii",
    factor: "{{factor}}×",
  },
  answer: {
    speed:
      "Fly {{destination}} at {{speed}} of the speed of light and Earth ages {{reference}} while you age only {{traveler}}.",
    slow: "Fly {{destination}} at {{speed}} of the speed of light and both you and Earth age about {{reference}}. The difference is too small to notice.",
    still: "Stay put and you never arrive. Your time and Earth's time also run at the same rate.",
    gravity:
      "Spend 1 hour at {{radius}} Schwarzschild radii from the center of a black hole, and {{reference}} will have passed far away.",
  },
  destinations: {
    "proxima-centauri": { name: "Proxima Centauri", route: "to Proxima Centauri" },
    "trappist-1": { name: "TRAPPIST-1", route: "to TRAPPIST-1" },
    "galactic-center": {
      name: "Center of the Milky Way",
      route: "to the center of the Milky Way",
    },
    andromeda: { name: "Andromeda Galaxy", route: "to the Andromeda Galaxy" },
  },
  calculator: {
    title: "How much would your time differ?",
    mode: "Scenario",
    modes: { speed: "Flying fast", gravity: "Near a black hole" },
    destination: "Destination",
    you: "You",
    reference: { speed: "Earth", gravity: "Far away" },
    never: "Never arrives",
    factor: "Time differs by",
    replay: "Run again",
    clocks: {
      speed: "When Earth's clock completes one turn, yours has come this far.",
      gravity: "When a distant clock completes one turn, yours has come this far.",
    },
    slider: { speed: "Speed", gravity: "Distance from the black hole's center" },
    ticks: { speed: "Common speeds", gravity: "Common distances (Schwarzschild radii)" },
    note: {
      speed:
        "Times are one way at constant speed, ignoring acceleration and braking. Fly back at the same speed and both times double.",
      gravity:
        "This assumes a black hole that does not spin, with you holding still rather than orbiting or falling. The horizon is at 1 Schwarzschild radius. Nothing can hold still inside it, so there is no stationary observer there and the slider stops at 1.0001.",
    },
    interstellar:
      "On Miller's planet in the film Interstellar, <hour>1 hour equals 7 years on Earth</hour>, a factor of about 60,000. Next to a black hole that does not spin, you would have to hover at 1.0000000003 Schwarzschild radii to get that. The film's black hole <spin>spins very fast</spin>, which is a different case from the one here.",
  },
  blackHole: {
    label:
      "A black hole drawn to scale, with you at {{radius}} Schwarzschild radii from its center",
    horizon: "Horizon",
    horizonNote: "1, not even light escapes",
    photonSphere: "Photon sphere",
    photonSphereNote: "1.5, light can travel in circles",
    stableOrbit: "Innermost stable circular orbit",
    stableOrbitNote: "3, any closer is unstable",
    you: "You",
    youNote: "{{radius}}",
    scale:
      "The Schwarzschild radius is the radius of the horizon, and it grows with the black hole's mass. For a black hole with the mass of the Sun, it is about 3 km.",
  },
  window: {
    title: "What would you see out the window near light speed?",
    answer:
      "The stars crowd together straight ahead and that part of the sky turns blue and bright, while the sides and the view behind go almost black. At 90% of light speed, every star from the front half of the sky appears within 26° of straight ahead. At 99%, it is only 8°.",
    still: "The view ahead on the way to Proxima Centauri at 90% of light speed.",
    label: "The sky seen from the ship. Use the arrow keys to look around.",
    speeds: "Speed",
    rest: "At rest",
    ahead: "Look ahead",
    behind: "Look back",
    // 分成三句，預留最長的高度
    flying: "Flying {{destination}} at {{speed}} of light speed.",
    resting: "At rest, before setting off.",
    cone: "Every star from the front half of the sky is now within {{angle}} of straight ahead, and light from straight ahead has {{shift}} times its usual frequency.",
    back: "Stars behind turn red and faint until they almost vanish. Light from straight behind has only {{shift}} times its usual frequency.",
    backSlow:
      "Stars behind look slightly redder and dimmer. Light from straight behind has only {{shift}} times its usual frequency.",
    restingCone: "The stars are where you see them from Earth.",
    degrees: "{{angle}}°",
    underOne: "1°",
    hint: "Drag to look around.",
    note: "The stars and the Milky Way come from real star catalogs and are then transformed with special relativity: <aberration>aberration</aberration> crowds the stars forward, and the <doppler>Doppler effect</doppler> makes light ahead bluer and light behind redder. The view is always from near Earth, and faint stars that would brighten into view are not drawn. The Milky Way is brighter than it looks to the eye. At 99.9999% of light speed even the cosmic microwave background would turn into visible light, which is not drawn either.",
  },
  accelerated: {
    title: "How far could you get in a lifetime by accelerating all the way?",
    answer:
      "On paper, far enough to reach the Andromeda Galaxy, and beyond. Suppose the ship speeds up for the first half and slows down for the second, always as strongly as Earth's gravity, so it feels like standing on the ground. The closer it gets to the speed of light, the slower time passes on board, so although the Andromeda Galaxy is more than 90 times farther than the center of the Milky Way, it adds only about 9 years on board. These are one-way trips that stop at the destination.",
    traveler: "{{years}} on board",
    earth: "{{years}} on Earth",
    limit:
      "This is only <rocket>what the equations of relativity give</rocket>, not something we can build. Even with a perfectly efficient engine, taking 1 kg to a place 30,000 light-years away and stopping there would need about 950,000 tonnes of fuel.",
  },
  satellites: {
    title: "Satellite navigation corrects for it every day",
    answer:
      "Clocks on GPS satellites run about 38 microseconds a day faster than clocks on the ground, and the system is designed to correct for it. Two kinds of time dilation add up to that number:",
    gravity: "About 20,000 km up, where gravity is weaker (general relativity)",
    speed: "Moving at about 14,000 km/h (special relativity)",
    total: "Total per day",
    microseconds: "{{value}} µs",
    drift:
      "38 microseconds sounds tiny, but without the correction, positions would drift by <gps>about 10 km every day</gps>.",
    flight:
      "You can measure it on a plane, too. In 1971, physicists flew atomic clocks around the world on commercial jets. Compared with clocks on the ground, <flight>they lost 59 nanoseconds flying east and gained 273 flying west</flight>, in line with what relativity predicts.",
  },
  faq: {
    title: "Common questions",
    real: {
      question: "Is time dilation real?",
      answer:
        "Time dilation is real, and it has been measured many times. Raise an atomic clock by just 33 cm and you can detect it <nist>running faster</nist>. In everyday life, the difference is far too small to feel.",
    },
    feeling: {
      question: "Would a traveler feel time slowing down?",
      answer:
        "A traveler would not feel time slowing down. Watches, heartbeats and thoughts on board all keep the same pace, so everything seems normal. Only after returning to Earth and comparing clocks would they find that less time had passed for them. From their point of view, they arrive early because the trip got shorter: at 90% of light speed, the 4.25 light-years to Proxima Centauri shrink to about 1.9.",
    },
    limit: {
      question: "Why can't anything go faster than light?",
      answer:
        "Nothing with mass can go faster than light, because the closer it gets to light speed, the more energy it takes to speed up further. Reaching light speed would take <nasa>an infinite amount of energy</nasa>. That is why the slider stops at 99.9999%: you can always get closer, but never reach 100%.",
    },
  },
  method: {
    title: "How it is calculated",
    speed:
      "Flying fast uses special relativity: the factor is 1 ÷ √(1 − v²/c²), where v is your speed and c is the speed of light.",
    gravity:
      "Being near a black hole uses the Schwarzschild solution of general relativity: the factor is 1 ÷ √(1 − 1/r), where r is the distance from the center in Schwarzschild radii.",
    distances:
      "Distances used: Proxima Centauri, <proxima>4.25 light-years</proxima>; TRAPPIST-1, <trappist>about 40 light-years</trappist> (40.5 in the calculation); the center of the Milky Way, <center>about 26,700 light-years</center>; the Andromeda Galaxy, <andromeda>about 2.5 million light-years</andromeda>.",
  },
} satisfies typeof zhTW;
