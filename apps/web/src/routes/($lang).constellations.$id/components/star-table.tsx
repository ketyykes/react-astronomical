import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format-number";

import type { ConstellationDetails } from "../constellation-details.server";

/** 距離越遠誤差越大：10 光年內留一位小數，超過 100 光年只留兩位有效數字 */
function formatDistance(lightYears: number, locale: Locale): string {
  if (lightYears < 100) {
    return formatNumber(lightYears, locale, lightYears < 10 ? 1 : 0);
  }
  return formatNumber(Number(lightYears.toPrecision(2)), locale);
}

export function StarTable({ details: { id, stars } }: { details: ConstellationDetails }) {
  const { t } = useTranslation("constellations");
  const { locale } = useLocale();
  const title = t("detail.stars.title", { name: t(`names.${id}`) });
  const hasUnknown = stars.some(({ distanceLightYears }) => distanceLightYears === null);
  const notes = [t("detail.stars.note")];
  // 沒有專有名稱的星在圖上只標編號
  if (locale === "zh-TW" && stars.some(({ chartName, designation }) => chartName !== designation)) {
    notes.push(t("detail.stars.names"));
  }
  if (hasUnknown) {
    notes.push(t("detail.stars.unknown"));
  }

  return (
    <ContentSection title={title} note={notes.join(locale === "en" ? " " : "")}>
      <table aria-label={title} className="w-full text-left tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
            <th scope="col">{t("detail.stars.name")}</th>
            <th scope="col">{t("detail.stars.designation")}</th>
            <th scope="col" className="text-right">
              {t("detail.stars.magnitude")}
            </th>
            <th scope="col" className="text-right">
              {t("detail.stars.distance")}
            </th>
          </tr>
        </thead>
        <tbody>
          {stars.map(({ id: starId, name, designation, magnitude, distanceLightYears }) => (
            <tr key={starId} className="border-b *:py-3 *:align-baseline *:not-last:pr-3">
              <th scope="row" className="font-bold">
                {name}
              </th>
              <td>{designation}</td>
              <td className="text-right">{formatNumber(magnitude, locale, 1)}</td>
              <td className="text-right whitespace-nowrap">
                {distanceLightYears === null
                  ? "—"
                  : t("detail.stars.lightYears", {
                      distance: formatDistance(distanceLightYears, locale),
                    })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {stars.some((star) => star.id === "betelgeuse") && (
        <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey="detail.stars.betelgeuse"
            components={{
              near: <SourceLink href="https://doi.org/10.3847/1538-4357/abb8db" />,
              far: <SourceLink href="https://doi.org/10.3847/1538-3881/aa6ff9" />,
            }}
          />
        </p>
      )}
    </ContentSection>
  );
}
