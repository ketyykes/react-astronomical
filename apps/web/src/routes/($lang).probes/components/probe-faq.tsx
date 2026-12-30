import { FaqSection } from "@/components/faq-section";

const VOYAGER_FAQ = "https://science.nasa.gov/mission/voyager/frequently-asked-questions/";

const QUESTIONS = {
  leaving: { nasa: VOYAGER_FAQ },
  contact: {
    nasa: "https://www.nasa.gov/directorates/somd/space-communications-navigation-program/what-is-the-deep-space-network/",
  },
  destination: { nasa: VOYAGER_FAQ },
};

export function ProbeFaq() {
  return <FaqSection namespace="probes" questions={QUESTIONS} />;
}
