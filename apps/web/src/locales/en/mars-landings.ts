import type zhTW from "../zh-TW/mars-landings";

export default {
  meta: {
    title: "Mars landing sites: where every lander is and which still work",
    description:
      "Turn a globe of Mars to see every soft landing, from Viking, Spirit and Opportunity to Curiosity, Perseverance and Zhurong, with dates, coordinates, what each one did and its status. Plus: why landing on Mars is hard, and whether anyone has been there.",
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
        "Because the Martian atmosphere is <thin>too thin for a parachute to do the job alone</thin>, yet thick enough to burn up a spacecraft. It takes a heat shield, a parachute and rockets. The trip from the top of the atmosphere to the ground lasts only about seven minutes, usually less time than a signal needs to reach Earth, so nobody can steer from here. That is why it is called the <terror>“seven minutes of terror”</terror>.",
    },
    active: {
      question: "Which Mars missions are still working on the ground?",
      answer:
        "As of December 2026, Curiosity and Perseverance are still working. <rovers>NASA's review of the year</rovers> says Perseverance has now driven farther than any other vehicle on another world, and that on December 23 Curiosity became the longest-operating spacecraft on another planet.",
    },
    people: {
      question: "Has anyone been to Mars?",
      answer:
        "No. So far <robots>only robots</robots> have landed on Mars. NASA's goal is to send astronauts there <plan>as early as the 2030s</plan>.",
    },
  },
  sources: {
    title: "Sources",
    missions:
      "Most coordinates come from images of the landing sites taken by the <hirise>HiRISE camera in orbit around Mars</hirise>. The rest come from the <nssdc>NASA Space Science Data Coordinated Archive (NSSDCA)</nssdc> and NASA mission pages. Only a rough position is known for Mars 3. The mission list is current to {{date}}.",
    image:
      "The Mars image is a <usgs>global mosaic from the US Geological Survey (USGS)</usgs>, assembled and colorized from Viking orbiter images. It has been scaled down here.",
    sunlight:
      "Day and night are worked out for the moment you opened the page, using data from <engine>Astronomy Engine</engine>. A day on Mars lasts about 24 hours and 40 minutes.",
  },
} satisfies typeof zhTW;
