import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

import { SOURCES } from "../sources";
import { ApophisFigure } from "./apophis-figure";

// 每一項說明裡各標籤的連結
const FACTS = {
  safe: { nasa: SOURCES.apophisSafe, esa: SOURCES.apophisEsa },
  when: { table: SOURCES.apophisApproaches },
  distance: { nasa: SOURCES.apophisFacts },
  size: {
    nasa: SOURCES.apophisSafe,
    esa: SOURCES.apophisEsa,
    rare: SOURCES.apophisFacts,
  },
  visible: { esa: SOURCES.ramses, horizons: SOURCES.horizons },
  missions: {
    ramses: SOURCES.ramses,
    assembly: SOURCES.ramsesAssembly,
    apex: SOURCES.osirisApex,
  },
} satisfies Record<string, Record<string, string>>;

type FactId = keyof typeof FACTS;

/** 阿波菲斯 2029 年的掠過；內容已確定，寫在語系檔，不隨名單查詢 */
export function ApophisSection() {
  const { t } = useTranslation("asteroids");

  return (
    <div id="apophis" className="scroll-mt-4">
      <ContentSection title={t("apophis.title")} note={t("apophis.note")}>
        <p className="max-w-prose text-lg leading-relaxed text-pretty">{t("apophis.answer")}</p>
        <div className="mt-8">
          <ApophisFigure />
        </div>
        <dl className="mt-8 border-t border-foreground">
          {(Object.keys(FACTS) as FactId[]).map((id) => (
            <div
              key={id}
              className="grid gap-x-6 gap-y-1 border-b py-4 leading-relaxed sm:grid-cols-[8.5rem_1fr]"
            >
              <dt className="font-bold text-balance">{t(`apophis.facts.${id}.title`)}</dt>
              <dd className="text-pretty">
                <Trans
                  t={t}
                  i18nKey={`apophis.facts.${id}.text`}
                  components={Object.fromEntries(
                    Object.entries(FACTS[id]).map(([tag, href]) => [
                      tag,
                      <SourceLink key={tag} href={href} />,
                    ]),
                  )}
                />
              </dd>
            </div>
          ))}
        </dl>
      </ContentSection>
    </div>
  );
}
