import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { LaunchWindow } from "@/lib/astronomy/mars.server";
import { formatMonth } from "@/lib/format-time";

/** 接下來的發射窗口；霍曼轉移是理想估計，因此日期只到年月 */
export function LaunchWindows({
  windows,
  recentWindow,
}: {
  windows: LaunchWindow[];
  recentWindow?: LaunchWindow;
}) {
  const { t } = useTranslation("mars");
  const { locale } = useLocale();
  const [next] = windows;

  return (
    <ContentSection title={t("windows.title")} note={t("windows.note")}>
      <div className="max-w-prose space-y-4 leading-relaxed text-pretty">
        <p className="text-lg leading-relaxed">
          {t("windows.next", {
            departure: formatMonth(next.date, locale, "UTC"),
            arrival: formatMonth(next.arrival, locale, "UTC"),
            days: next.flightDays,
          })}
        </p>
        {recentWindow && (
          <p>{t("windows.recent", { departure: formatMonth(recentWindow.date, locale, "UTC") })}</p>
        )}
        <p>{t("windows.estimate")}</p>
      </div>
      {/* 字級放大到放不下時，只捲動表格 */}
      <div className="relative mt-6 overflow-x-auto">
        <table aria-label={t("windows.table")} className="w-full text-left tabular-nums">
          <thead className="text-xs text-muted-foreground sm:text-sm">
            <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
              <th scope="col">{t("windows.departure")}</th>
              <th scope="col">{t("windows.arrival")}</th>
              <th scope="col">{t("windows.flight")}</th>
            </tr>
          </thead>
          <tbody>
            {windows.map(({ date, arrival, flightDays }) => (
              <tr key={date.toISOString()} className="border-b *:py-3 *:not-last:pr-3">
                <th scope="row" className="font-bold">
                  {formatMonth(date, locale, "UTC")}
                </th>
                <td>{formatMonth(arrival, locale, "UTC")}</td>
                <td>{t("windows.flightDays", { days: flightDays })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ContentSection>
  );
}
