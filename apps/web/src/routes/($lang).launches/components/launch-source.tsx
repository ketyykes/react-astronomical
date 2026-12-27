import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

export function LaunchSource({ updatedAt, city }: { updatedAt: Date; city: City }) {
  const { t } = useTranslation(["launches", "cities"]);
  const { locale } = useLocale();

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.data"
            values={{
              date: formatDate(updatedAt, locale, city.timeZone),
              time: formatTime(updatedAt, locale, city.timeZone),
              city: t(`cities:${city.id}`),
            }}
            components={{ spaceDevs: <SourceLink href="https://thespacedevs.com/llapi" /> }}
          />
        </p>
        <p>{t("sources.changes")}</p>
      </div>
    </ContentSection>
  );
}
