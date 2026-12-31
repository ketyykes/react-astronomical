import { FaqSection } from "@/components/faq-section";
import { useLocale } from "@/hooks/use-locale";
import { resolveAuroraPlace } from "@/lib/aurora/places";

import { getPowerUrl, SOURCE_PAGES } from "./official-pages";

const { scales, tips, limit } = SOURCE_PAGES;

const QUESTIONS = {
  taiwan: { scale: scales, may: "https://www.thenewslens.com/article/202590" },
  where: {
    power: getPowerUrl(resolveAuroraPlace("tromso")),
    bom: "https://media.bom.gov.au/social/blog/216/aurora-australis-coming-soon-to-a-night-sky-near-you",
  },
  stay: {
    fairbanks: "https://www.explorefairbanks.com/explore-the-area/aurora-season/",
    nwt: "https://spectacularnwt.com/story/the-northern-lights-by-the-numbers/",
  },
  kp: { tips, scale: scales, limit },
  when: { midnight: tips },
  cycle: {
    met: "https://www.metoffice.gov.uk/blog/2026/does-moving-towards-solar-minimum-mean-less-space-weather",
    noaa: "https://www.spaceweather.gov/products/solar-cycle-progression",
  },
  color: {
    eye: "https://www.spaceweather.gov/content/aurora-tutorial",
    height: "https://science.nasa.gov/sun/auroras/",
  },
};

export function AuroraFaq() {
  const { locale } = useLocale();
  // 英文版的讀者多半不在台灣，那一題排到最後
  const { taiwan, ...others } = QUESTIONS;
  const questions = locale === "en" ? { ...others, taiwan } : QUESTIONS;
  return <FaqSection namespace="aurora" questions={questions} />;
}
