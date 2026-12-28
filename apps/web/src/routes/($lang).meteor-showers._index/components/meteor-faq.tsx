import { FaqSection } from "@/components/faq-section";

const QUESTIONS = { time: {}, telescope: {}, zhr: {} };

export function MeteorFaq() {
  return <FaqSection namespace="meteors" questions={QUESTIONS} />;
}
