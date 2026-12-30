import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  time: {},
  telescope: {},
  fireball: {
    monash:
      "https://lens.monash.edu/comet-rocket-space-junk-or-meteor-heres-how-to-tell-your-fireballs-apart/",
    iss: "/iss",
  },
  zhr: {},
};

export function MeteorFaq() {
  return <FaqSection namespace="meteors" questions={QUESTIONS} />;
}
