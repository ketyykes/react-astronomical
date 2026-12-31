import { FaqSection } from "@/components/faq-section";

import { useResearchDate } from "../use-research-date";

const FACTS = "https://science.nasa.gov/exoplanets/facts/";

const QUESTIONS = {
  find: {
    transit: FACTS,
    wobble: "https://science.nasa.gov/exoplanets/how-we-find-and-characterize/",
  },
  candidates: { nasa: FACTS },
  second: {
    webb: "https://science.nasa.gov/missions/webb/nasa-webb-looks-at-earth-sized-habitable-zone-exoplanet-trappist-1-e/",
  },
  travel: { nasa: FACTS, voyager: "/probes" },
  names: { naming: "https://science.nasa.gov/exoplanets/how-do-exoplanets-get-their-names/" },
};

export function ExoplanetFaq() {
  return (
    <FaqSection namespace="exoplanets" questions={QUESTIONS} values={{ date: useResearchDate() }} />
  );
}
