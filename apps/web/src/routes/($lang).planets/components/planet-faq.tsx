import { FaqSection } from "@/components/faq-section";

const PARADE =
  "https://science.nasa.gov/solar-system/skywatching/planetary-alignments-and-planet-parades/";

const QUESTIONS = {
  venusOrJupiter: {
    position: "https://nightsky.jpl.nasa.gov/news/190/",
    brightness:
      "https://science.nasa.gov/solar-system/whats-up-august-2025-skywatching-tips-from-nasa/",
  },
  twinkle: {
    disc: "https://earthsky.org/space/why-dont-planets-twinkle-as-stars-do/",
  },
  uranusNeptune: {
    uranus:
      "https://astronomynow.com/2018/09/23/star-hop-your-way-to-viewing-planets-uranus-and-neptune-at-their-best/",
    neptune: "https://science.nasa.gov/neptune/neptune-facts/",
    binoculars: "https://www.astronomy.com/astronomy-for-beginners/ice-fishing/",
    telescope: PARADE,
  },
  parade: { line: PARADE, often: PARADE, list: PARADE },
};

export function PlanetFaq() {
  return <FaqSection namespace="planets" questions={QUESTIONS} />;
}
