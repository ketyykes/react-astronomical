import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

import { useStation } from "../station-context";

/** 兩座太空站的軌道資料來源不同，其餘限制相同 */
export function IssSource({ orbitEpoch, city }: { orbitEpoch: Date; city: City }) {
  const { t } = useTranslation(["iss", "tiangong", "cities"]);
  const { locale } = useLocale();
  const { id } = useStation();

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey={id === "tiangong" ? "tiangong:source" : "sources.data"}
            values={{
              date: formatDate(orbitEpoch, locale, city.timeZone),
              time: formatTime(orbitEpoch, locale, city.timeZone),
              city: t(`cities:${city.id}`),
            }}
            components={{
              issData: <SourceLink href="https://wheretheiss.at/w/developer" />,
              tle: <SourceLink href="https://tle.ivanstanojevic.me/" />,
              celestrak: <SourceLink href="https://celestrak.org/" />,
            }}
          />
        </p>
        <p>{t("sources.changes")}</p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.map"
            components={{
              naturalEarth: <SourceLink href="https://www.naturalearthdata.com/" />,
              textures: <SourceLink href="https://www.solarsystemscope.com/textures/" />,
              license: <SourceLink href="https://creativecommons.org/licenses/by/4.0/" />,
            }}
          />
        </p>
        <p>{t("sources.limits")}</p>
      </div>
    </ContentSection>
  );
}
