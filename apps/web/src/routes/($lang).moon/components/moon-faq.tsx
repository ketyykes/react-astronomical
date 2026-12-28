import { FaqSection } from "@/components/faq-section";

const QUESTIONS = { phases: {}, eclipses: { eclipses: "/eclipses" }, quarters: {} };

export function MoonFaq() {
  return <FaqSection namespace="moon" questions={QUESTIONS} />;
}
