import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

// 每天的時間差（微秒）；負號使用減號字元才會與數字等寬
const EFFECTS = [
  { key: "gravity", value: "+45" },
  { key: "speed", value: "−7" },
  { key: "total", value: "+38" },
] as const;

/** 已被證實的實際案例：衛星導航的時鐘修正與環球飛行實驗 */
export function SatelliteClocks() {
  const { t } = useTranslation("time-dilation");

  return (
    <ContentSection title={t("satellites.title")}>
      <div className="max-w-prose space-y-4 leading-relaxed text-pretty">
        <p>{t("satellites.answer")}</p>
        <dl className="border-t">
          {EFFECTS.map(({ key, value }) => (
            <div
              key={key}
              className="flex items-baseline justify-between gap-4 border-b py-2 last:font-bold"
            >
              <dt>{t(`satellites.${key}`)}</dt>
              <dd className="shrink-0 tabular-nums">{t("satellites.microseconds", { value })}</dd>
            </div>
          ))}
        </dl>
        <p>
          <Trans
            t={t}
            i18nKey="satellites.drift"
            components={{
              gps: (
                <SourceLink href="https://www.astronomy.ohio-state.edu/pogge.1/Ast162/Unit5/gps.html" />
              ),
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="satellites.flight"
            components={{ flight: <SourceLink href="https://pubmed.ncbi.nlm.nih.gov/17779918/" /> }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
