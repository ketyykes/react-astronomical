import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  delay: {},
  daytime: {},
  neighbor: {},
  phases: {},
  quarters: {},
  illusion: {
    illusion:
      "https://science.nasa.gov/solar-system/the-moon-illusion-why-does-the-moon-look-so-big-sometimes/",
  },
  eclipses: { eclipses: "/eclipses" },
};

export function MoonFaq() {
  return <FaqSection namespace="moon" questions={QUESTIONS} />;
}
