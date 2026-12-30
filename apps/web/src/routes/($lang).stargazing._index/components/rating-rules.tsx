import type { ReactElement } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";

const PAGES = {
  sun: "/sun",
  tonight: "/",
  milkyWay: "/milky-way",
  meteors: "/meteor-showers",
};

/** 三個等級的標準，以及雲量、天黑與月光的說明 */
export function RatingRules() {
  const { t } = useTranslation("stargazing");
  const getCityPath = useCityPath();
  const links: Record<string, ReactElement> = Object.fromEntries(
    Object.entries(PAGES).map(([tag, path]) => [
      tag,
      <Link
        key={tag}
        to={getCityPath(path)}
        className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      />,
    ]),
  );

  return (
    <ContentSection title={t("rules.title")}>
      <dl className="divide-y border-y">
        {(["good", "mixed", "poor"] as const).map((rating) => (
          <div key={rating} className="grid grid-cols-[6rem_1fr] gap-x-4 py-3 leading-relaxed">
            <dt className="font-bold">{t(`nights.ratings.${rating}`)}</dt>
            <dd className="text-pretty">{t(`rules.${rating}`)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 space-y-3 leading-relaxed text-pretty">
        <p>{t("rules.cloud")}</p>
        <p>{t("rules.moon")}</p>
        <p>
          <Trans t={t} i18nKey="rules.links" components={links} />
        </p>
      </div>
    </ContentSection>
  );
}
