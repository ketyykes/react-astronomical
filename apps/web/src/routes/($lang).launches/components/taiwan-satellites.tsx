import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";

import type { TaiwanSatellite } from "../taiwan-satellite";
import { formatLaunchMoment, getStatusName } from "./format-launch";

/** 台灣下一顆衛星的發射時間；時間取自同一份發射資料，來源沒有列出時才用公布的目標月份 */
export function TaiwanSatellites({ satellite, city }: { satellite: TaiwanSatellite; city: City }) {
  const { t } = useTranslation(["launches", "cities"]);
  const { locale } = useLocale();

  function getAnswer() {
    if (!("launch" in satellite)) return t(`taiwan.${satellite.kind}`);
    const { kind, launch } = satellite;
    return t(`taiwan.${kind}`, {
      when: formatLaunchMoment(t, launch, locale, city.timeZone, t(`cities:${city.id}`)),
      status: getStatusName(t, launch.status),
    });
  }

  return (
    <ContentSection title={t("taiwan.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        <p className="text-lg">{getAnswer()}</p>
        <p>
          <Trans
            t={t}
            i18nKey="taiwan.program"
            components={{
              cna: <SourceLink href="https://www.cna.com.tw/news/afe/202612280190.aspx" />,
              focus: <SourceLink href="https://focustaiwan.tw/sci-tech/202612280017" />,
              tasa: <SourceLink href="https://www.tasa.org.tw/" />,
            }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
