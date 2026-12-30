import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { TelescopePlanet, TelescopeView } from "@/lib/astronomy/telescope-view.server";
import { formatNumber } from "@/lib/format-number";

// 滿月的平均視直徑（角秒）
const MOON_DIAMETER_ARCSEC = 1865;
const EARTH_RADIUS_KM = 6378.1;
/** 距離、大小、自轉與公轉 */
export function PlanetFacts({
  id,
  facts: { radiusKm, distanceKm, lightMinutes, diameter },
  isTonight,
}: {
  id: TelescopePlanet;
  facts: TelescopeView;
  isTonight: boolean;
}) {
  const { t } = useTranslation("planet-pages");
  const { locale } = useLocale();
  const minutes = Math.round(lightMinutes);
  const ratio = radiusKm / EARTH_RADIUS_KM;

  return (
    <ContentSection title={t(isTonight ? "facts.title.now" : "facts.title.other")}>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-x-6 gap-y-5">
        <Fact label={t("facts.distance")}>
          {t("facts.distanceValue", {
            hundredMillionKm: formatNumber(distanceKm / 1e8, locale, 2),
            millionKm: formatNumber(distanceKm / 1e6, locale),
          })}
        </Fact>
        <Fact label={t("facts.light")}>
          {minutes < 60
            ? t("facts.lightMinutes", { minutes })
            : t("facts.lightHours", { hours: Math.floor(minutes / 60), minutes: minutes % 60 })}
        </Fact>
        <Fact
          label={t("facts.diameter")}
          note={t("facts.diameterNote", { ratio: Math.round(MOON_DIAMETER_ARCSEC / diameter) })}
        >
          {t("facts.diameterValue", { arcsec: formatNumber(diameter, locale, 1) })}
        </Fact>
        <Fact label={t("facts.size")}>
          {t("facts.sizeValue", { ratio: formatNumber(ratio, locale, ratio < 1 ? 2 : 1) })}
        </Fact>
        <Fact label={t("facts.day")}>{t(`facts.days.${id}`)}</Fact>
        <Fact label={t("facts.year")}>{t(`facts.years.${id}`)}</Fact>
      </dl>
    </ContentSection>
  );
}

function Fact({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 tabular-nums">
        <span className="text-xl sm:text-2xl">{children}</span>
        {note && <span className="mt-1 block text-sm text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}
