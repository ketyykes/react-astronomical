import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  safety: { nasa: "https://science.nasa.gov/eclipses/safety/" },
  kinds: {},
  frequency: {},
};

export function EclipseFaq() {
  return <FaqSection namespace="eclipses" questions={QUESTIONS} />;
}
