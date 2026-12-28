import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";

const PARADE =
  "https://science.nasa.gov/solar-system/skywatching/planetary-alignments-and-planet-parades/";

// 鍵對應語系檔答案中的標籤；以 / 開頭的是站內頁面
const QUESTIONS = [
  {
    id: "align",
    links: { closest: "/solar-system?date=1982-03-10", line: PARADE },
  },
  {
    id: "nearest",
    links: {
      venus: "https://science.nasa.gov/venus/venus-facts/",
      average: "https://physicstoday.aip.org/opinion/venus-is-not-earths-closest-neighbor",
    },
  },
  {
    id: "hidden",
    links: {
      mars: "https://www.nasa.gov/solar-system/whats-mars-solar-conjunction-and-why-does-it-matter/",
      mercury: PARADE,
      neptune: PARADE,
      planets: "/planets",
    },
  },
] as const;

export function SolarSystemFaq() {
  const { t } = useTranslation("solar-system");
  const getCityPath = useCityPath();

  function createLink(href: string) {
    if (!href.startsWith("/")) {
      return <SourceLink href={href} />;
    }
    return (
      <Link
        to={getCityPath(href)}
        className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      />
    );
  }

  return (
    <ContentSection title={t("faq.title")}>
      <div className="space-y-8">
        {QUESTIONS.map(({ id, links }) => (
          <div key={id}>
            <h3 className="text-lg font-bold text-balance">{t(`faq.${id}.question`)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey={`faq.${id}.answer`}
                components={Object.fromEntries(
                  Object.entries(links).map(([tag, href]) => [tag, createLink(href)]),
                )}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
