import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { NOTABLE_IDS, type NotableId } from "@/lib/exoplanets/notable";

import { useResearchDate } from "../use-research-date";

const ARXIV = "https://arxiv.org/abs";

// 說明裡各標籤的來源
const SOURCES: Record<NotableId, Record<string, string>> = {
  "proxima-cen-b": { eso: "https://www.eso.org/public/news/eso1629/" },
  "51-peg-b": { nobel: "https://www.nobelprize.org/prizes/physics/2019/press-release/" },
  "psr-b1257-12-c": {
    nasa: "https://science.nasa.gov/universe/exoplanets/will-the-real-first-exoplanet-please-stand-up/",
  },
  "trappist-1-e": {
    webb: "https://science.nasa.gov/missions/webb/nasa-webb-looks-at-earth-sized-habitable-zone-exoplanet-trappist-1-e/",
  },
  "kepler-186-f": {
    first: "https://www.nasa.gov/image-article/kepler-186f-first-earth-size-planet-habitable-zone/",
    doubt: `${ARXIV}/1901.00506`,
  },
  "k2-18-b": { webb: `${ARXIV}/2507.12622`, doubt: `${ARXIV}/2505.13407` },
  "55-cnc-e": {
    esa: "https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_hints_at_atmosphere_around_rocky_exoplanet",
  },
  "hd-189733-b": { nasa: "https://science.nasa.gov/resource/blue-and-bizarre/" },
  "kepler-16-b": { doyle: `${ARXIV}/1109.3432` },
  "lhs-1140-b": {
    webb: `${ARXIV}/2406.15136`,
    helium: `${ARXIV}/2607.14326`,
    doubt: `${ARXIV}/2608.13470`,
  },
  "toi-700-e": {
    tess: "https://www.nasa.gov/universe/nasas-tess-discovers-planetary-systems-second-earth-size-world/",
  },
  "wasp-12-b": {
    decay: `${ARXIV}/1911.09131`,
    hubble: "https://www.stsci.edu/contents/news-releases/2017/news-2017-38",
  },
};

export function isNotable(id: string): id is NotableId {
  return (NOTABLE_IDS as readonly string[]).includes(id);
}

/** 代表性行星的說明，附來源連結 */
export function NotableText({ id }: { id: NotableId }) {
  const { t } = useTranslation("exoplanets");
  const date = useResearchDate();

  return (
    <Trans
      t={t}
      i18nKey={`notable.planets.${id}`}
      values={{ date }}
      components={Object.fromEntries(
        Object.entries(SOURCES[id]).map(([tag, href]) => [
          tag,
          <SourceLink key={tag} href={href} />,
        ]),
      )}
    />
  );
}
