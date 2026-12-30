import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const SOURCES = {
  mmx: "https://global.jaxa.jp/press/2026/10/20261020-1_e.html",
  mmxPlan: "https://www.esa.int/Science_Exploration/Space_Science/MMX_factsheet",
  mmxReturn: "https://www.mmx.jaxa.jp/en/",
  escapade:
    "https://science.nasa.gov/science-research/heliophysics/nasas-escapade-completes-powered-earth-flybys-now-en-route-to-mars/",
  curiosity:
    "https://www.nasa.gov/missions/mars-science-laboratory/curiosity-rover/nasas-curiosity-mars-rover-becomes-longest-operating-surface-mission/",
  perseverance:
    "https://science.nasa.gov/blogs/mars/2026/12/11/nasas-perseverance-returns-to-normal-radio-operations/",
  curiosityPhotos: "https://mars.nasa.gov/msl/multimedia/raw-images/",
  perseverancePhotos: "https://mars.nasa.gov/mars2020/multimedia/raw-images/",
  mro: "https://science.nasa.gov/blogs/mars/2026/12/08/nasas-2001-mars-odyssey-ceases-operations-perseverance-returns-to-science/",
  express: "https://www.esa.int/missions/about-us/directorates/science/mars-express",
  tgo: "https://www.esa.int/exomars",
  hope: "https://www.zawya.com/en/press-release/government-news/hope-probe-marks-six-years-of-scientific-leadership-in-mars-exploration-402070",
  tianwen: "https://destevez.net/2026/08/tianwen-1-safe-mode-telemetry/",
  odyssey: "https://science.nasa.gov/mission/odyssey/",
  maven: "https://science.nasa.gov/mission/maven/",
};
const GROUPS = ["enroute", "surface", "orbit", "ended"] as const;

/** 正在飛去、在地面、在軌道上，以及最近結束的任務 */
export function MarsMissions() {
  const { t } = useTranslation("mars");
  const links = Object.fromEntries(
    Object.entries(SOURCES).map(([key, href]) => [key, <SourceLink key={key} href={href} />]),
  );

  return (
    <ContentSection title={t("missions.title")} note={t("missions.note")}>
      <dl className="space-y-6">
        {GROUPS.map((group) => (
          <div key={group}>
            <dt className="text-lg font-bold">{t(`missions.${group}.title`)}</dt>
            <dd className="mt-1 max-w-prose leading-relaxed text-pretty">
              <Trans t={t} i18nKey={`missions.${group}.text`} components={links} />
            </dd>
          </div>
        ))}
      </dl>
    </ContentSection>
  );
}
