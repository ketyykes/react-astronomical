import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import type { Source } from "@/lib/agent/define-resource.server";

import { InlineCode } from "./inline-code";

export function UsageNotes() {
  const { t } = useTranslation("developers");

  return (
    <ContentSection title={t("usage.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>{t("usage.cache")}</p>
        <p>
          <Trans t={t} i18nKey="usage.rateLimit" components={{ code: <InlineCode /> }} />
        </p>
        <p>
          <Trans t={t} i18nKey="usage.cite" components={{ code: <InlineCode /> }} />
        </p>
      </div>
    </ContentSection>
  );
}

export function DataSources({ sources }: { sources: Source[] }) {
  const { t } = useTranslation("developers");

  return (
    <ContentSection title={t("sources.title")}>
      <ul className="space-y-2">
        {sources.map(({ name, url }) => (
          <li key={url}>
            <SourceLink href={url}>{name}</SourceLink>
          </li>
        ))}
      </ul>
      <p className="mt-4 leading-relaxed text-pretty">{t("sources.limits")}</p>
    </ContentSection>
  );
}
