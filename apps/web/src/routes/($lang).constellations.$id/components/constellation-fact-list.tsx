import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import { formatNumber } from "@/lib/format-number";
import resources from "@/locales";

import type { ConstellationDetails } from "../constellation-details.server";
import { getVisibleLatitudesText } from "../constellation-text";

// IAU 縮寫的第一個字母大寫，名稱有兩個字的還有另一個大寫字母
const TWO_WORD_ABBREVIATIONS: Partial<Record<IauConstellationId, string>> = {
  cma: "CMa",
  cmi: "CMi",
  cra: "CrA",
  crb: "CrB",
  cvn: "CVn",
  lmi: "LMi",
  psa: "PsA",
  tra: "TrA",
  uma: "UMa",
  umi: "UMi",
};

function getAbbreviation(id: IauConstellationId): string {
  return TWO_WORD_ABBREVIATIONS[id] ?? id[0].toUpperCase() + id.slice(1);
}

/** 不隨城市與日期改變的基本資料 */
export function ConstellationFactList({ details }: { details: ConstellationDetails }) {
  const { t } = useTranslation(["constellations", "common", "cities"]);
  const { locale } = useLocale();
  const { id, area, areaRank, origin, visibility } = details;

  function getOriginText(): string {
    if (origin.type === "ptolemaic") {
      return t("detail.facts.ptolemaic");
    }
    if (origin.type === "argo") {
      return t("detail.facts.argo", { year: origin.year });
    }
    return t(`detail.facts.modern.${origin.creator}`, { year: origin.year });
  }

  const items: { label: string; value: string; note?: string }[] = [
    {
      label: t("detail.facts.latinName"),
      value: t("detail.facts.latinValue", {
        // 英文名稱就是拉丁名
        name: resources.en.constellations.names[id],
        abbreviation: getAbbreviation(id),
      }),
    },
    {
      label: t("detail.facts.area"),
      value: t("detail.facts.areaValue", { area: formatNumber(area, locale), rank: areaRank }),
    },
    { label: t("detail.facts.origin"), value: getOriginText() },
    {
      label: t("detail.facts.latitudes"),
      value: getVisibleLatitudesText(t, visibility.visibleLatitudes),
      note: t("detail.facts.latitudesNote"),
    },
  ];

  return (
    <ContentSection title={t("detail.facts.title")}>
      <dl className="border-t border-foreground">
        {items.map(({ label, value, note }) => (
          <div
            key={label}
            className="grid gap-x-4 gap-y-1 border-b py-3 sm:grid-cols-[8rem_1fr] sm:items-baseline"
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd>
              <span className="block leading-relaxed text-pretty tabular-nums first-letter:uppercase">
                {value}
              </span>
              {note && (
                <span className="block text-sm leading-relaxed text-muted-foreground">{note}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </ContentSection>
  );
}
