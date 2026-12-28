import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  count: {
    beagle:
      "https://www.esa.int/Science_Exploration/Space_Science/Mars_Express/Beagle-2_lander_found_on_Mars",
  },
  hard: {
    thin: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/landing-on-mars-a-tricky-feat/",
    terror:
      "https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/how-we-land-on-mars/",
  },
  active: {
    longest:
      "https://www.nasa.gov/missions/mars-science-laboratory/curiosity-rover/nasas-curiosity-mars-rover-becomes-longest-operating-surface-mission/",
    distance:
      "https://www.nasa.gov/missions/mars-2020-perseverance/perseverance-rover/nasas-mars-rovers-close-out-year-of-records-new-science/",
  },
  people: {
    robots: "https://science.nasa.gov/mars/facts/",
    plan: "https://www.nasa.gov/humans-in-space/humans-to-mars/",
  },
};

export function MarsLandingsFaq() {
  return <FaqSection namespace="mars-landings" questions={QUESTIONS} />;
}
