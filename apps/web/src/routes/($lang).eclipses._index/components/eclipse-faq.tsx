import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  safety: { nasa: "https://science.nasa.gov/eclipses/safety/" },
  bloodMoon: { nasa: "https://science.nasa.gov/moon/eclipses/" },
  kinds: {},
  frequency: {},
};

export function EclipseFaq() {
  return <FaqSection namespace="eclipses" questions={QUESTIONS} />;
}
