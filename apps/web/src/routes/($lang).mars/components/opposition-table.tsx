import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { MarsOpposition } from "@/lib/astronomy/mars.server";
import { formatNumber } from "@/lib/format-number";
import { formatMonth, getFormatter } from "@/lib/format-time";

import { formatDistance, getDistanceValues } from "./format-mars";

// 圓點直徑（px）與視直徑（角秒）的比例，讓各次衝的大小可以直接比較
const PX_PER_ARCSEC = 1.4;

export function OppositionTable({ oppositions }: { oppositions: MarsOpposition[] }) {
  const { t } = useTranslation("mars");
  const { locale } = useLocale();
  const dateFormatter = getFormatter(locale, {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const closest = oppositions.reduce((a, b) => (b.distanceKm < a.distanceKm ? b : a));

  return (
    <ContentSection title={t("oppositions.title")} note={t("oppositions.note")}>
      <p className="max-w-prose leading-relaxed text-pretty">
        {t("oppositions.why", {
          month: formatMonth(closest.time, locale, "UTC"),
          distance: formatDistance(t, closest.distanceKm, locale),
        })}
      </p>
      {/* 字級放大到放不下時，只捲動表格 */}
      <div className="relative mt-6 overflow-x-auto">
        <table aria-label={t("oppositions.title")} className="w-full text-left tabular-nums">
          <thead className="text-xs text-muted-foreground sm:text-sm">
            <tr className="border-b border-foreground *:pb-2 *:align-bottom *:font-normal *:break-keep *:not-last:pr-1.5 sm:*:not-last:pr-3">
              <th scope="col">{t("oppositions.date")}</th>
              <th scope="col">{t("oppositions.distance")}</th>
              <th scope="col">{t("oppositions.magnitude")}</th>
              <th scope="col">{t("oppositions.diameter")}</th>
            </tr>
          </thead>
          <tbody>
            {oppositions.map(({ time, distanceKm, magnitude, angularDiameterArcsec }) => (
              <tr
                key={time.toISOString()}
                className="h-14 border-b text-sm *:not-last:pr-1.5 sm:text-base sm:*:not-last:pr-3"
              >
                <th scope="row" className="font-bold whitespace-nowrap">
                  <time dateTime={time.toISOString().slice(0, 10)}>
                    {dateFormatter.format(time)}
                  </time>
                </th>
                <td>{t("oppositions.distanceValue", getDistanceValues(distanceKm, locale))}</td>
                <td>{formatNumber(magnitude, locale, 1)}</td>
                <td>
                  <span className="flex items-center gap-1 sm:gap-2">
                    <span className="flex w-4.5 shrink-0 justify-center sm:w-9">
                      <span
                        className="aspect-square shrink-0 scale-50 rounded-full bg-planet sm:scale-100"
                        style={{ width: Math.round(angularDiameterArcsec * PX_PER_ARCSEC) }}
                      />
                    </span>
                    {formatNumber(angularDiameterArcsec, locale, 1)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ContentSection>
  );
}
