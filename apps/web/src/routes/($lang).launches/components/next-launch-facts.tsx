import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import type { Launch } from "@/lib/launches";

import { getOrbitName } from "./format-launch";
import { LaunchStatus } from "./launch-status";

/** 開頭句子沒有提到的細節；英文的任務說明收合 */
export function NextLaunchFacts({ launch }: { launch: Launch }) {
  const { t } = useTranslation("launches");
  const { status, provider, orbit, missionDescription } = launch;

  return (
    <ContentSection title={t("facts.title")}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
        <Fact label={t("facts.status")}>
          <LaunchStatus status={status} />
        </Fact>
        <Fact label={t("facts.provider")}>
          <span lang="en">{provider}</span>
        </Fact>
        <Fact label={t("facts.orbit")}>{orbit ? getOrbitName(t, orbit) : t("facts.unknown")}</Fact>
      </dl>
      {missionDescription && (
        <details className="mt-6">
          <summary className="w-fit cursor-pointer underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2">
            {t("facts.description")}
          </summary>
          <p
            lang="en"
            className="mt-3 max-w-prose text-sm leading-relaxed text-pretty wrap-anywhere"
          >
            {missionDescription}
          </p>
        </details>
      )}
    </ContentSection>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 wrap-anywhere">{children}</dd>
    </div>
  );
}
