import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const PARADE =
  "https://science.nasa.gov/solar-system/skywatching/planetary-alignments-and-planet-parades/";

// 鍵對應語系檔答案中的標籤
const QUESTIONS = [
  {
    id: "venusOrJupiter",
    sources: {
      position: "https://nightsky.jpl.nasa.gov/news/190/",
      brightness:
        "https://science.nasa.gov/solar-system/whats-up-august-2025-skywatching-tips-from-nasa/",
    },
  },
  {
    id: "twinkle",
    sources: {
      disc: "https://earthsky.org/space/why-dont-planets-twinkle-as-stars-do/",
    },
  },
  {
    id: "uranusNeptune",
    sources: {
      uranus:
        "https://astronomynow.com/2018/09/23/star-hop-your-way-to-viewing-planets-uranus-and-neptune-at-their-best/",
      neptune: "https://science.nasa.gov/neptune/neptune-facts/",
      binoculars: "https://www.astronomy.com/astronomy-for-beginners/ice-fishing/",
      telescope: PARADE,
    },
  },
  { id: "parade", sources: { line: PARADE, often: PARADE, list: PARADE } },
] as const;

export function PlanetFaq() {
  const { t } = useTranslation("planets");

  return (
    <ContentSection title={t("faq.title")}>
      <div className="space-y-8">
        {QUESTIONS.map(({ id, sources }) => (
          <div key={id}>
            <h3 className="text-lg font-bold text-balance">{t(`faq.${id}.question`)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey={`faq.${id}.answer`}
                components={Object.fromEntries(
                  Object.entries(sources).map(([tag, href]) => [tag, <SourceLink href={href} />]),
                )}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
