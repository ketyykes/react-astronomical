import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { Launch } from "@/lib/launches.server";

import { getOrbitName } from "./format-launch";
import { LaunchStatus } from "./launch-status";

/** 開頭句子沒有提到的細節 */
export function NextLaunchFacts({ launch }: { launch: Launch }) {
  const { t } = useTranslation("launches");
  const { status, provider, orbit, missionDescription } = launch;

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
      <Fact label={t("facts.status")}>
        <LaunchStatus status={status} />
      </Fact>
      <Fact label={t("facts.provider")}>
        <span lang="en">{provider}</span>
      </Fact>
      <Fact label={t("facts.orbit")}>{orbit ? getOrbitName(t, orbit) : t("facts.unknown")}</Fact>
      {missionDescription && (
        <Fact label={t("facts.description")} className="col-span-full">
          <span lang="en" className="block max-w-prose text-sm leading-relaxed text-pretty">
            {missionDescription}
          </span>
        </Fact>
      )}
    </dl>
  );
}

function Fact({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 wrap-anywhere">{children}</dd>
    </div>
  );
}
