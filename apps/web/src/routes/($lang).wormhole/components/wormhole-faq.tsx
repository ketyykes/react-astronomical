import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

// James 等人（2015），Am. J. Phys. 83, 486：蟲洞的研究現況、Ellis 度規與《星際效應》的做法
const VISUALIZING_WORMHOLE = "https://arxiv.org/abs/1502.03809";
const ASTROPHYSICAL_WORMHOLES = "https://arxiv.org/abs/2105.00881";

// 鍵對應語系檔答案中的標籤
const QUESTIONS = [
  {
    id: "exist",
    sources: {
      evidence:
        "https://www.port.ac.uk/news-events-and-blogs/blogs/academic-expertise/wormholes-may-not-exist-weve-found-they-reveal-something-deeper-about-time-and-the-universe",
      search: ASTROPHYSICAL_WORMHOLES,
    },
  },
  { id: "travel", sources: { pinch: VISUALIZING_WORMHOLE } },
  {
    id: "blackHole",
    sources: {
      horizon: "https://science.nasa.gov/universe/black-holes/anatomy/",
      traversable: ASTROPHYSICAL_WORMHOLES,
      shortcut: "https://science.nasa.gov/universe/black-holes/",
    },
  },
  {
    id: "computed",
    sources: {
      metric: VISUALIZING_WORMHOLE,
      exotic: "https://www.spacetimetravel.org/wurmlochflug",
    },
  },
  { id: "interstellar", sources: { paper: VISUALIZING_WORMHOLE } },
] as const;

export function WormholeFaq() {
  const { t } = useTranslation("wormhole");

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
