import type zhTW from "../zh-TW/mars-landings";

export default {
  meta: {
    title: "Mars landing sites: where every lander is and which still work",
    description:
      "Turn a globe of Mars to see every soft landing, from Viking, Spirit and Opportunity to Curiosity, Perseverance and Zhurong, with dates, coordinates, what each one did and its status. Plus: why landing on Mars is hard.",
  },
  name: "Mars landing sites",
  title: "Mars landing sites",
  link: "See where every Mars landing came down",
  answer:
    "As of {{date}}, {{count}} missions have made soft landings on Mars, though {{silent}} went silent after touching down. {{active}} are still working. The latest landing was {{latest}} on {{latestDate}}.",
  scope:
    "A soft landing means the spacecraft slowed down before touching the ground. Missions that crashed or were lost on the way down are not listed.",
  list: "Mars landings",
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
  },
} satisfies typeof zhTW;
