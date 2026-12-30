import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import type { TelescopePlanet } from "@/lib/astronomy/telescope-view.server";

import { LinkedText } from "./linked-text";

const TOOLS = ["nakedEye", "binoculars", "telescope"] as const;

const STAR_HOP =
  "https://astronomynow.com/2018/09/23/star-hop-your-way-to-viewing-planets-uranus-and-neptune-at-their-best/";

// 答案裡各標籤的來源
const LINKS: Record<TelescopePlanet, Record<string, string>> = {
  mercury: { guide: "https://www.skyatnightmagazine.com/advice/skills/observing-mercury" },
  venus: {
    nasa: "https://science.nasa.gov/venus/venus-facts/",
    clouds: "https://coolcosmos.ipac.caltech.edu/ask/42-Why-is-Venus-so-bright-in-the-night-sky",
  },
  jupiter: {
    nasa: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/octobers-night-sky-notes-from-galileo-to-clipper-exploring-jupiters-moons/",
    baa: "https://britastro.org/2017/observers-challenge-jupiters-great-red-spot",
  },
  saturn: {
    guide: "https://www.skyatnightmagazine.com/advice/observing-saturn-telescope",
    size: "https://www.space.com/stargazing/skywatching-kit/how-to-see-saturn-and-jupiter-with-a-telescope",
    titan:
      "https://science.nasa.gov/solar-system/skywatching/night-sky-network/sept2024-night-sky-notes/",
  },
  uranus: { guide: STAR_HOP },
  neptune: {
    nasa: "https://science.nasa.gov/neptune/neptune-facts/",
    guide: STAR_HOP,
    parade:
      "https://science.nasa.gov/solar-system/skywatching/planetary-alignments-and-planet-parades/",
  },
};

/** 肉眼、雙筒望遠鏡與天文望遠鏡各看得到什麼 */
export function PlanetTools({ id }: { id: TelescopePlanet }) {
  const { t } = useTranslation(["planet-pages", "planets"]);

  return (
    <ContentSection title={t("tools.title")}>
      <dl className="border-t border-foreground">
        {TOOLS.map((tool) => (
          <div key={tool} className="grid gap-x-5 gap-y-1 border-b py-4 sm:grid-cols-[8rem_1fr]">
            <dt className="font-bold">{t(`tools.names.${tool}`)}</dt>
            <dd className="leading-relaxed text-pretty">
              <LinkedText textKey={`tools.${id}.${tool}`} links={LINKS[id]} />
            </dd>
          </div>
        ))}
      </dl>
      {/* 只有這兩顆會貼著太陽 */}
      {(id === "mercury" || id === "venus") && (
        <p className="mt-6 max-w-prose leading-relaxed text-pretty">
          <Trans t={t} i18nKey="planets:events.warning" components={{ safety: <strong /> }} />
        </p>
      )}
    </ContentSection>
  );
}
