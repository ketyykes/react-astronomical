import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  daily: { sidereal: "https://astronomy.swinburne.edu.au/cosmos/S/Sidereal+Day" },
  mirror: {},
  fewer: { bortle: "https://en.wikipedia.org/wiki/Bortle_scale" },
};

export function SkyFaq() {
  return <FaqSection namespace="sky-chart" questions={QUESTIONS} />;
}
