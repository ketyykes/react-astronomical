import { FaqSection } from "@/components/faq-section";

const SCALES = "https://www.spaceweather.gov/noaa-scales-explanation";
const TIPS = "https://www.spaceweather.gov/content/tips-viewing-aurora";

const QUESTIONS = {
  taiwan: { scale: SCALES, may: "https://www.thenewslens.com/article/202590" },
  kp: { tips: TIPS, scale: SCALES, low: TIPS },
  when: {
    equinox: "https://www.ncei.noaa.gov/news/chasing-northern-lights",
    midnight: TIPS,
  },
  color: {
    eye: "https://www.spaceweather.gov/content/aurora-tutorial",
    height: "https://science.nasa.gov/sun/auroras/",
  },
};

export function AuroraFaq() {
  return <FaqSection namespace="aurora" questions={QUESTIONS} />;
}
