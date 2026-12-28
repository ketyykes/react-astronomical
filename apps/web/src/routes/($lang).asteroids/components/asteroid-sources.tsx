import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatFullDate, formatTime } from "@/lib/format-time";

import { PAGE_TIME_ZONES } from "../asteroid-format";
import { SOURCES } from "../sources";

/** updatedAt 為 null 代表拿不到名單 */
export function AsteroidSources({ updatedAt }: { updatedAt: Date | null }) {
  const { t } = useTranslation("asteroids");
  const { locale } = useLocale();
  const timeZone = PAGE_TIME_ZONES[locale];

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.list"
            components={{ cad: <SourceLink href={SOURCES.cad} /> }}
          />
          {/* 英文句子之間需要空格，中文不用 */}
          {locale === "en" && " "}
          {updatedAt &&
            t("sources.updated", {
              date: formatFullDate(updatedAt, locale, timeZone),
              time: formatTime(updatedAt, locale, timeZone),
            })}
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.limits"
            components={{ sentry: <SourceLink href={SOURCES.sentry} /> }}
          />
        </p>
        <p>{t("sources.time")}</p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.size"
            components={{ size: <SourceLink href={SOURCES.sizeTable} /> }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
