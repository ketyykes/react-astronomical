import type { Ref } from "react";
import { useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";

import { formatRadiusValue, formatValue, getDisplayName } from "../exoplanet-text";
import { useResearchDate } from "../use-research-date";
import { Fact, getLongest } from "./fact";
import { isNotable, NotableText } from "./notable-text";

/** 選取的行星：說明、距離、大小與怎麼發現的 */
export function PlanetDetails({ planet, ref }: { planet: Exoplanet; ref: Ref<HTMLElement> }) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();
  const { id, name, distance, radius, isRadiusEstimated, year, method, isControversial } = planet;

  function getSize(): string {
    if (radius === null) {
      return t("noData");
    }
    return t(isRadiusEstimated ? "details.sizeEstimated" : "details.sizeMeasured", {
      value: formatRadiusValue(radius, isRadiusEstimated, locale),
    });
  }

  return (
    // 看不見的那一份與說明疊在同一格，撐出最長說明的高度，切換行星時下方的內容才不會移動
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={t("details.label")}
      className="grid content-start border-t border-foreground pt-5 outline-none *:col-start-1 *:row-start-1"
    >
      <div className="min-w-0">
        <div aria-live="polite">
          <h2 className="text-2xl font-bold wrap-anywhere">{getDisplayName(name, locale)}</h2>
          {isNotable(id) && (
            <p className="mt-3 leading-relaxed text-pretty">
              <NotableText id={id} />
            </p>
          )}
          {isControversial && !isNotable(id) && (
            <p className="mt-3 leading-relaxed text-pretty">{t("details.controversial")}</p>
          )}
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
          <Fact label={t("details.distance")}>
            {distance === null
              ? t("noData")
              : t("details.distanceValue", { value: formatValue(distance, locale) })}
          </Fact>
          <Fact label={t("details.size")}>{getSize()}</Fact>
          <Fact label={t("details.year")}>{year}</Fact>
          <Fact label={t("details.method")}>{t(`methods.${method}`)}</Fact>
        </dl>
        <p className="mt-4 text-sm text-muted-foreground">
          <SourceLink
            href={`https://exoplanetarchive.ipac.caltech.edu/overview/${encodeURIComponent(name)}`}
          >
            {t("details.source")}
          </SourceLink>
        </p>
      </div>
      <div aria-hidden data-md-skip className="invisible min-w-0">
        <p className="text-2xl font-bold">{t("noData")}</p>
        <p className="mt-3 leading-relaxed text-pretty">
          {getLongest(
            Object.values(t("notable.planets", { returnObjects: true, date: useResearchDate() })),
          ).replace(/<[^>]+>/g, "")}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
          <Fact label={t("details.distance")}>
            {t("details.distanceValue", { value: formatValue(27_700, locale) })}
          </Fact>
          <Fact label={t("details.size")}>{t("details.sizeEstimated", { value: "0.69" })}</Fact>
          <Fact label={t("details.year")}>2026</Fact>
          <Fact label={t("details.method")}>
            {getLongest(Object.values(t("methods", { returnObjects: true })))}
          </Fact>
        </dl>
        <p className="mt-4 text-sm">{t("details.source")}</p>
      </div>
    </section>
  );
}
