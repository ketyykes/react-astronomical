import { FaqSection } from "@/components/faq-section";

const PARADE =
  "https://science.nasa.gov/solar-system/skywatching/planetary-alignments-and-planet-parades/";

const QUESTIONS = {
  align: { closest: "/solar-system?date=1982-03-10", line: PARADE },
  nearest: {
    venus: "https://science.nasa.gov/venus/venus-facts/",
    average: "https://physicstoday.aip.org/opinion/venus-is-not-earths-closest-neighbor",
  },
  hidden: {
    mars: "https://www.nasa.gov/solar-system/whats-mars-solar-conjunction-and-why-does-it-matter/",
    mercury: PARADE,
    neptune: PARADE,
    planets: "/planets",
  },
};

export function SolarSystemFaq() {
  return <FaqSection namespace="solar-system" questions={QUESTIONS} />;
}
