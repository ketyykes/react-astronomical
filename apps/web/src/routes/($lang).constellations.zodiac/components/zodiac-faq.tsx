import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
  difference: { precession: "https://pwg.gsfc.nasa.gov/stargaze/Sprecess.htm" },
  ophiuchus: { nasa: "https://nasa.tumblr.com/post/150688852794/zodiac" },
  visible: { constellations: "/constellations" },
  change: {},
};

export function ZodiacFaq() {
  return <FaqSection namespace="zodiac" questions={QUESTIONS} />;
}
