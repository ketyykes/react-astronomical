import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { IssPosition } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";

import { getDistanceToCity } from "../city-distance";

/** 某一時刻的位置數值；regionName 是該位置所在地區的名稱 */
export function IssFacts({
  position,
  regionName,
  city,
}: {
  position: IssPosition;
  regionName: string;
  city: City;
}) {
  const { t } = useTranslation(["iss", "cities"]);
  const { locale } = useLocale();
  const { latitude, longitude, altitudeKm, speedKmh, isSunlit } = position;
  const formatKm = (km: number) => t("now.facts.km", { value: formatNumber(km, locale) });

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:effects:gap-x-3">
      <Fact label={t("now.facts.region")}>{regionName}</Fact>
      <Fact label={t("now.facts.coordinates")}>
        {/* 固定分成兩行，數字變長時才不會忽然換行而推動下方內容 */}
        <span className="block">
          {t(latitude < 0 ? "now.facts.south" : "now.facts.north", {
            degrees: formatNumber(Math.abs(latitude), locale, 1),
          })}
        </span>{" "}
        <span className="block">
          {t(longitude < 0 ? "now.facts.west" : "now.facts.east", {
            degrees: formatNumber(Math.abs(longitude), locale, 1),
          })}
        </span>
      </Fact>
      <Fact label={t("now.facts.altitude")}>{formatKm(altitudeKm)}</Fact>
      <Fact label={t("now.facts.speed")}>
        {t("now.facts.kmPerHour", { value: formatNumber(speedKmh, locale) })}
      </Fact>
      <Fact label={t("now.facts.distance", { city: t(`cities:${city.id}`) })}>
        {formatKm(getDistanceToCity(position, city))}
      </Fact>
      <Fact label={t("now.facts.sunlight")}>
        {t(isSunlit ? "now.facts.sunlit" : "now.facts.shadow")}
      </Fact>
    </dl>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg tabular-nums lg:effects:text-base">{children}</dd>
    </div>
  );
}
