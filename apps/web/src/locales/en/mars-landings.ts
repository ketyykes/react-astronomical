import type zhTW from "../zh-TW/mars-landings";

export default {
  meta: {
    title: "Mars landing sites: where every soft landing came down",
    description:
      "Turn a globe of Mars to see every soft landing, from Viking, Spirit and Opportunity to Curiosity, Perseverance and Zhurong, with dates, coordinates, what each one did and how it turned out. Plus: why landing on Mars is hard.",
  },
  name: "Mars landing sites",
  title: "Mars landing sites",
  link: "See where every Mars landing came down",
  answer:
    "As of {{date}}, {{count}} missions have made soft landings on Mars, though {{silent}} went silent after touching down. {{active}} are still working. The latest landing was {{latest}} on {{latestDate}}.",
  scope:
    "A soft landing means the spacecraft slowed down before touching the ground. Missions that crashed or were lost on the way down are not listed.",
  list: "Mars landings",
  sunset: {
    title: "Watch the sunset from where {{mission}} landed",
    skyTitle: "Look at the sky from where {{mission}} landed",
    intro:
      "Dust turns the Martian sky yellowish brown, yet at sunset the area around the Sun glows blue. <blue>The fine dust lets blue light pass through more directly</blue>, while yellow and red light scatter across the whole sky. The sky stays bright <late>long after sunset, sometimes for up to two hours</late>, because dust high above is still in sunlight.",
    drawing: "Illustration: sunset on Mars, with a brown sky and a blue glow around the Sun",
    label:
      "The Martian ground and sky from the landing site. Drag or use the arrow keys to look around",
    play: "Play",
    pause: "Pause",
    stops: { rise: "Sunrise", noon: "Noon", set: "Sunset", midnight: "Midnight" },
    slider: "One day on Mars",
    earth: "Earth",
    time: "{{time}} local solar time",
    world: "On Earth: {{date}}, {{time}} (UTC)",
    sunUp: "The Sun is {{altitude}}° high in the {{direction}}.",
    sunOverhead: "The Sun is almost overhead, {{altitude}}° high.",
    sunAtHorizon: "The Sun is on the horizon in the {{direction}}.",
    sunDown: "The Sun is {{altitude}}° below the horizon in the {{direction}}.",
    earthUp: "The Earth is {{altitude}}° high in the {{direction}} and looks like a bright star.",
    earthHidden:
      "The Earth is {{altitude}}° high in the {{direction}}, but the sky is too bright to see it easily.",
    earthDown: "The Earth is below the horizon.",
    day: "On this Martian day the Sun rises at {{rise}} and sets at {{set}}. The Sun is highest at 12:00. A Martian day lasts about 24 hours 40 minutes, slightly longer than a day on Earth.",
    alwaysUp:
      "On this Martian day the Sun stays above the horizon all day, so there is no sunset. The Sun is highest at 12:00. A Martian day lasts about 24 hours 40 minutes.",
    alwaysDown:
      "On this Martian day the Sun never rises. It comes closest to the horizon at 12:00. A Martian day lasts about 24 hours 40 minutes.",
    note: "The directions of the Sun, Earth and stars and the size of the Sun are calculated, and the Sun looks smaller than it does from Earth. The brightness of Earth is illustrative. The sky color is worked out from how dust scatters sunlight. The amount of dust and how much blue light it absorbs are approximations, and a dust storm would look very different. The rocks and distant hills are illustrative, not the real terrain, and sunrise and sunset times do not account for hills. The brightness is adjusted as the light changes, so the night looks brighter than it would to your eyes. The two moons of Mars and clouds are not drawn.",
  },
  faq: {
    title: "Common questions",
    count: {
      question: "How many Mars landings have succeeded?",
      answer:
        "As of the end of 2026 there have been 12 soft landings, and 10 of those missions went on to work as planned. The other two were Mars 3, which went silent less than two minutes after landing, and Beagle 2, which <beagle>landed safely but with its antenna covered</beagle> and never sent a signal.",
    },
    hard: {
      question: "Why is it so hard to land on Mars?",
      answer:
        "Because the Martian atmosphere is <thin>too thin for a parachute to do the job alone</thin>, yet thick enough to burn up a spacecraft. It takes a heat shield, a parachute and rockets. The trip from the top of the atmosphere to the ground lasts only about seven minutes, usually less time than a signal needs to reach Earth, so nobody can steer from here. That is why it is called the <terror>“seven minutes of terror”</terror>. The heaviest landers so far weighed about 1 metric ton. <heavy>Crewed missions need more than 20</heavy>, which calls for new ways to land.",
    },
  },
  sources: {
    title: "Sources",
    missions:
      "Coordinates give the position of the lander itself. They come from the <nssdc>NASA Space Science Data Coordinated Archive (NSSDCA)</nssdc>, other NASA publications and research papers, linked under each mission. Only a rough position is known for Mars 3. The mission list is current to {{date}}.",
    image:
      "The Mars image is a <usgs>global mosaic from the US Geological Survey (USGS)</usgs>, assembled and colorized from Viking orbiter images. It is in the public domain and has been scaled down here.",
    sunlight:
      "Day and night are worked out for the moment you opened the page, using data from <engine>Astronomy Engine</engine>. A day on Mars lasts about 24 hours and 40 minutes.",
    stars: "The Milky Way in the live view is <map>a NASA image built from star catalogs</map>.",
  },
} satisfies typeof zhTW;
