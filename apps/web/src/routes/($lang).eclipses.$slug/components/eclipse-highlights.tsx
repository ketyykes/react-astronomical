import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { type EclipseType, formatDuration } from "@/lib/eclipse-format";

import type { EclipseSummary } from "../eclipse-details.server";
import { getEclipseName, getKindName } from "../eclipse-text";

/** 路徑地圖的錨點 */
export const MAP_ID = "eclipse-map";
// 這次日食常被稱為「世紀日食」，說明原因
const CENTURY_ECLIPSE = "total-solar-eclipse-2027-08-02";
const LINK_CLASS =
  "underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 開頭答案之後：哪裡看得最久、所選城市下一次什麼時候看得到，以及這一次特別的地方 */
export function EclipseHighlights({
  eclipse,
  city,
  longest,
  nextVisible,
}: {
  eclipse: EclipseSummary;
  city: City;
  longest: { name: string; durationSeconds: number } | null;
  nextVisible: { eclipse: EclipseSummary; localType: EclipseType } | null;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  // 環食在路徑以外的城市只是日偏食，要說清楚
  const isLocalKind = nextVisible?.eclipse.kind === nextVisible?.localType.kind;
  return (
    <div className="space-y-3 text-lg leading-relaxed text-pretty empty:hidden">
      {longest && (
        <p>
          <Trans
            t={t}
            i18nKey={`detail.highlights.${eclipse.kind === "annular" ? "annular" : "total"}`}
            values={{
              name: longest.name,
              duration: formatDuration(t, "solar", longest.durationSeconds),
            }}
            components={{ path: <a href={`#${MAP_ID}`} className={LINK_CLASS} /> }}
          />
        </p>
      )}
      {eclipse.slug === CENTURY_ECLIPSE && (
        <p>
          <Trans
            t={t}
            i18nKey="detail.highlights.century"
            components={{
              space: (
                <SourceLink href="https://www.space.com/total-solar-eclipse-2027-complete-guide-where-when-how-to-see-it" />
              ),
            }}
          />
        </p>
      )}
      {nextVisible && (
        <p>
          <Trans
            t={t}
            i18nKey={`detail.highlights.next.${eclipse.type}${isLocalKind ? "" : "Local"}`}
            values={{
              city: t(`cities:${city.id}`),
              name: getEclipseName(t, locale, nextVisible.eclipse),
              kind: getKindName(t, nextVisible.localType),
            }}
            components={{
              eclipse: (
                <Link
                  to={getCityPath(`/eclipses/${nextVisible.eclipse.slug}`)}
                  className={LINK_CLASS}
                />
              ),
            }}
          />
        </p>
      )}
    </div>
  );
}
