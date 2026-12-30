import { FaqSection } from "@/components/faq-section";

const VOYAGER_FAQ = "https://science.nasa.gov/mission/voyager/frequently-asked-questions/";

const QUESTIONS = {
  leaving: { nasa: VOYAGER_FAQ },
  instruments: {
    nasa: "https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/",
  },
  lifetime: {
    nasa: "https://science.nasa.gov/blogs/voyager/2026/08/04/nasa-engineers-help-prolong-voyager-2s-science-mission/",
  },
  contact: {
    nasa: "https://www.nasa.gov/directorates/somd/space-communications-navigation-program/what-is-the-deep-space-network/",
  },
  destination: { nasa: VOYAGER_FAQ },
};

export function ProbeFaq() {
  return <FaqSection namespace="probes" questions={QUESTIONS} />;
}
