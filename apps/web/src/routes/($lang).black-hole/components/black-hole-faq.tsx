import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";

const NASA_OVERVIEW = "https://science.nasa.gov/universe/black-holes/";
const NASA_TYPES = "https://science.nasa.gov/universe/black-holes/types/";
const NASA_QUESTIONS =
  "https://science.nasa.gov/universe/10-questions-you-might-have-about-black-holes/";
const NASA_FALL =
  "https://science.nasa.gov/universe/black-holes/supermassive-black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/";

// 鍵對應語系檔答案中的標籤
const QUESTIONS = [
  {
    id: "exist",
    sources: {
      ligo: "https://www.ligo.caltech.edu/news/ligo20160211",
      image:
        "https://eventhorizontelescope.org/press-release-april-10-2019-astronomers-capture-first-image-black-hole",
      nobel: "https://www.nobelprize.org/prizes/physics/2020/press-release/",
    },
  },
  { id: "noodle", sources: { noodle: NASA_QUESTIONS, stellar: NASA_FALL } },
  { id: "outside", sources: { frozen: NASA_FALL } },
  {
    id: "sun",
    sources: {
      mass: NASA_TYPES,
      dwarf: "https://science.nasa.gov/sun/facts/",
      orbit: NASA_QUESTIONS,
    },
  },
  { id: "suck", sources: { same: NASA_OVERVIEW, earth: NASA_QUESTIONS } },
  {
    id: "simplified",
    sources: {
      spin: NASA_OVERVIEW,
      nasa: "https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/",
    },
  },
] as const;

export function BlackHoleFaq() {
  const { t } = useTranslation("black-hole");
  const getCityPath = useCityPath();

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
                components={{
                  ...Object.fromEntries(
                    Object.entries(sources).map(([tag, href]) => [tag, <SourceLink href={href} />]),
                  ),
                  dilation: (
                    <Link
                      to={getCityPath("/time-dilation?mode=gravity")}
                      className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                    />
                  ),
                }}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
