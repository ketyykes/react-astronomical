import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  real: {
    nist: "https://www.nist.gov/news-events/news/2010/09/nist-pair-aluminum-atomic-clocks-reveal-einsteins-relativity-personal-scale",
  },
  feeling: {},
  limit: { nasa: "https://imagine.gsfc.nasa.gov/features/cosmic/nearest_star_info.html" },
};

export function DilationFaq() {
  return <FaqSection namespace="time-dilation" questions={QUESTIONS} />;
}
