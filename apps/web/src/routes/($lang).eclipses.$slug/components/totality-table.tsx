import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { formatDuration } from "@/lib/eclipse-format";
import type { TotalityCity } from "@/lib/eclipse-map/totality-cities.server";

import { LocalTime } from "./local-time";
import { SafetyLink } from "./safety-link";

/** 全食帶裡的主要城市：幾點、全食多久、太陽多高 */
export function TotalityTable({ cities }: { cities: TotalityCity[] }) {
  const { t } = useTranslation("eclipses");

  return (
    <ContentSection title={t("detail.totality.title")} note={t("detail.totality.note")}>
      {/* 字級放大到放不下時，只捲動表格 */}
      <div className="relative -m-1 overflow-x-auto p-1">
        <table
          aria-label={t("detail.totality.title")}
          className="w-full text-left tabular-nums max-sm:text-sm max-[22.4rem]:text-xs"
        >
          <thead className="text-xs text-muted-foreground sm:text-sm">
            <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-2 sm:*:not-last:pr-3">
              <th scope="col">{t("detail.totality.city")}</th>
              <th scope="col">{t("detail.totality.time")}</th>
              <th scope="col">{t("detail.totality.duration")}</th>
              <th scope="col" className="text-right">
                {t("detail.phases.altitude.solar")}
              </th>
            </tr>
          </thead>
          <tbody>
            {cities.map(({ id, timeZone, time, durationSeconds, altitude }) => (
              <tr
                key={id}
                className="border-b *:py-3 *:align-baseline *:not-last:pr-2 sm:*:not-last:pr-3"
              >
                <th scope="row" className="font-bold">
                  {t(`detail.totality.names.${id}`)}
                </th>
                <td>
                  <LocalTime time={time} timeZone={timeZone} />
                </td>
                <td className="whitespace-nowrap">{formatDuration(t, "solar", durationSeconds)}</td>
                <td className="text-right">{Math.round(altitude)}°</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SafetyLink i18nKey="detail.totality.safety" className="mt-4 text-sm leading-relaxed" />
    </ContentSection>
  );
}
