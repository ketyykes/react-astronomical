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
};

export function MarsLandingsFaq() {
  return <FaqSection namespace="mars-landings" questions={QUESTIONS} />;
}
