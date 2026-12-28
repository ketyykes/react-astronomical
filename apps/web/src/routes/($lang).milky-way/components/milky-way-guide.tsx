import type { ReactElement } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";

import { SOURCES } from "../sources";

const STEPS = ["dark", "eyes", "where", "look", "south"] as const;

/** 怎麼看：地點、適應黑暗、方向與看起來的樣子；南半球的方向說法不同 */
export function MilkyWayGuide({ isSouth }: { isSouth: boolean }) {
  const { t } = useTranslation("milky-way");
  const getCityPath = useCityPath();

  const links: Record<string, ReactElement> = Object.fromEntries(
    Object.entries(SOURCES).map(([tag, href]) => [tag, <SourceLink key={tag} href={href} />]),
  );
  for (const id of ["sco", "sgr"]) {
    links[id] = (
      <Link
        to={getCityPath(`/constellations/${id}`)}
        className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      />
    );
  }

  function getTextKey(step: (typeof STEPS)[number]) {
    if (isSouth && (step === "dark" || step === "where")) {
      return `guide.${step}.southText` as const;
    }
    return `guide.${step}.text` as const;
  }

  return (
    <ContentSection title={t("guide.title")}>
      <div className="space-y-8">
        {STEPS.map((step) => (
          <div key={step}>
            <h3 className="text-lg font-bold text-balance">{t(`guide.${step}.title`)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <Trans t={t} i18nKey={getTextKey(step)} components={links} />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
