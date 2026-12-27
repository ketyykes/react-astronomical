import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { formatDuration, getPercent } from "@/lib/eclipse-format";

import type { EclipseFacts, EclipseSummary } from "../eclipse-details.server";
import { getKindName, getPlaceName } from "../eclipse-text";

export function EclipseFactList({
  eclipse,
  facts,
}: {
  eclipse: EclipseSummary;
  facts: EclipseFacts;
}) {
  const { t } = useTranslation("eclipses");
  const items: { label: string; value: string }[] = [];

  function formatHours(seconds: number): string {
    const minutes = Math.round(seconds / 60);
    return t("detail.facts.hoursMinutes", {
      hours: Math.floor(minutes / 60),
      minutes: minutes % 60,
    });
  }

  function getApproximate(duration: string): string {
    return t("detail.facts.approximate", { duration });
  }

  if (facts.type === "solar") {
    const { durationSeconds, obscuration } = facts;
    const isTotal = obscuration === 1;
    if (durationSeconds) {
      items.push({
        label: t(isTotal ? "detail.facts.totalDuration" : "detail.facts.annularDuration"),
        value: getApproximate(formatDuration(t, "solar", durationSeconds)),
      });
    }
    if (!isTotal) {
      items.push({ label: t("detail.facts.coverage"), value: `${getPercent(obscuration)}%` });
    }
    items.push({ label: t("detail.facts.greatest"), value: getPlaceName(t, facts) });
  } else {
    const { totalSeconds, partialSeconds, penumbralSeconds, obscuration } = facts;
    if (totalSeconds > 0) {
      items.push({
        label: t("detail.facts.lunarTotalDuration"),
        value: getApproximate(formatDuration(t, "lunar", totalSeconds)),
      });
    } else if (partialSeconds > 0) {
      items.push({ label: t("detail.facts.lunarCoverage"), value: `${getPercent(obscuration)}%` });
    }
    if (partialSeconds > 0) {
      items.push({
        label: t("detail.facts.lunarPartialDuration"),
        value: getApproximate(formatHours(partialSeconds)),
      });
    }
    items.push({
      label: t("detail.facts.lunarDuration"),
      value: getApproximate(formatHours(penumbralSeconds)),
    });
  }

  return (
    <ContentSection
      title={t("detail.facts.title", { kind: getKindName(t, eclipse) })}
      note={t("detail.facts.note")}
    >
      <dl className="flex flex-wrap gap-x-10 gap-y-6">
        {items.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-xl tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </ContentSection>
  );
}
