import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import type { TelescopePlanet } from "@/lib/astronomy/telescope-view.server";

import { LinkedText } from "./linked-text";

const VENUS_FACTS = "https://science.nasa.gov/venus/venus-facts/";
const JUPITER_FACTS = "https://science.nasa.gov/jupiter/jupiter-facts/";

// 各題的來源，順序就是頁面上的順序
const QUESTIONS: Record<TelescopePlanet, Record<string, Record<string, string>>> = {
  mercury: {
    hard: { guide: "https://www.skyatnightmagazine.com/advice/skills/observing-mercury" },
    hot: { nasa: "https://science.nasa.gov/mercury/facts/", venus: VENUS_FACTS },
  },
  venus: {
    bright: {
      clouds: "https://coolcosmos.ipac.caltech.edu/ask/42-Why-is-Venus-so-bright-in-the-night-sky",
    },
    star: { nasa: VENUS_FACTS },
  },
  jupiter: {
    redSpot: {
      baa: "https://britastro.org/2017/observers-challenge-jupiters-great-red-spot",
      nasa: JUPITER_FACTS,
    },
    moons: { moons: "https://science.nasa.gov/jupiter/jupiter-moons/", nasa: JUPITER_FACTS },
  },
  saturn: {
    rings: {
      nasa: "https://science.nasa.gov/missions/hubble/hubble-views-saturn-ring-plane-crossing/",
    },
    moons: { moons: "https://science.nasa.gov/saturn/moons/" },
  },
  uranus: {
    tilt: { nasa: "https://science.nasa.gov/uranus/facts/" },
    discovery: { nasa: "https://science.nasa.gov/uranus/facts/" },
  },
  neptune: { discovery: { nasa: "https://science.nasa.gov/neptune/neptune-facts/" } },
};

/** 這顆行星的常見問題 */
export function PlanetQuestions({ id }: { id: TelescopePlanet }) {
  const { t } = useTranslation("planet-pages");
  // 每顆行星的題目不同，鍵由 QUESTIONS 決定
  const getText = t as unknown as (key: string) => string;

  return (
    <ContentSection title={t("faq.title")}>
      <div className="space-y-8">
        {Object.entries(QUESTIONS[id]).map(([question, links]) => (
          <div key={question}>
            <h3 className="text-lg font-bold text-balance">
              {getText(`faq.${id}.${question}.question`)}
            </h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <LinkedText textKey={`faq.${id}.${question}.answer`} links={links} />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
