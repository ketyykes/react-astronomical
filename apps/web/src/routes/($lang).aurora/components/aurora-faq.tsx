import { FaqSection } from "@/components/faq-section";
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
    met: "https://www.metoffice.gov.uk/blog/2026/declining-phase-for-suns-activity-but-whats-next",
  },
  color: {
    eye: "https://www.spaceweather.gov/content/aurora-tutorial",
    height: "https://science.nasa.gov/sun/auroras/",
  },
};

export function AuroraFaq() {
  return <FaqSection namespace="aurora" questions={QUESTIONS} />;
}
