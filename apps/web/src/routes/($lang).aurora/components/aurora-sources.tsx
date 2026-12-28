import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatDate, formatTime } from "@/lib/format-time";

import { PAGE_TIME_ZONES } from "../aurora-format";
import { OFFICIAL_PAGES } from "./official-pages";

export function AuroraSources({
  kpUpdatedAt,
  mapObservedAt,
}: {
  kpUpdatedAt?: Date;
  mapObservedAt?: Date;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const timeZone = PAGE_TIME_ZONES[locale];
  const getMoment = (date: Date) => ({
    date: formatDate(date, locale, timeZone),
    time: formatTime(date, locale, timeZone),
  });

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.noaa"
            components={{
              forecast: <SourceLink href={OFFICIAL_PAGES.forecast} />,
              map: <SourceLink href={OFFICIAL_PAGES.map} />,
              outlook: <SourceLink href={OFFICIAL_PAGES.outlook} />,
            }}
          />
        </p>
        {kpUpdatedAt && <p>{t("sources.updatedKp", getMoment(kpUpdatedAt))}</p>}
        {mapObservedAt && <p>{t("sources.updatedMap", getMoment(mapObservedAt))}</p>}
        <p>
          <Trans
            t={t}
            i18nKey="sources.computed"
            components={{
              engine: <SourceLink href="https://github.com/cosinekitty/astronomy" />,
              naturalEarth: <SourceLink href="https://www.naturalearthdata.com/" />,
            }}
          />
        </p>
        <p>{t("sources.limits")}</p>
      </div>
    </ContentSection>
  );
}
