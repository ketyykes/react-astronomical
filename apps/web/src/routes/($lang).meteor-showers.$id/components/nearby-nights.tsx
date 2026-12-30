import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { NearbyNight } from "@/lib/astronomy/meteor-showers.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime, getFormatter } from "@/lib/format-time";
import { getMoonKey } from "@/lib/meteor-format";

/** 極大前後幾晚的比較：最佳時段、顆數與月光 */
export function NearbyNights({ nights, city }: { nights: NearbyNight[]; city: City }) {
  const { t } = useTranslation("meteors");
  const { locale } = useLocale();
  const { timeZone } = city;
  const weekday = getFormatter(locale, { timeZone, weekday: "short" });
  const highest = Math.max(...nights.map(({ best }) => best?.rate ?? 0));

  return (
    <ContentSection title={t("detail.nights.title")} note={t("detail.nights.note")}>
      {/* 字級放大到放不下時，只捲動表格 */}
      <div className="relative -m-1 overflow-x-auto p-1">
        <table aria-label={t("detail.nights.title")} className="w-full text-left tabular-nums">
          <thead className="text-xs text-muted-foreground sm:text-sm">
            <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
              <th scope="col">{t("detail.nights.night")}</th>
              <th scope="col">{t("detail.nights.window")}</th>
              <th scope="col">{t("detail.nights.rate")}</th>
              <th scope="col">{t("detail.nights.moon")}</th>
            </tr>
          </thead>
          <tbody>
            {nights.map(({ nightStart, best, moon }) => (
              <tr
                key={nightStart.toISOString()}
                className={cn(
                  "border-b *:py-3 *:align-baseline *:not-last:pr-3",
                  best?.rate === highest && "font-bold",
                )}
              >
                <th scope="row" className="[font-weight:inherit] whitespace-nowrap">
                  {formatDate(nightStart, locale, timeZone, "short")}{" "}
                  <span className="text-xs text-muted-foreground">
                    {weekday.format(nightStart)}
                  </span>
                </th>
                {best ? (
                  <>
                    <td>
                      {formatTime(best.from, locale, timeZone)}–
                      {formatTime(best.to, locale, timeZone)}
                    </td>
                    <td className="whitespace-nowrap">
                      {t("rate.count", { count: best.rate })}
                      {best.rate === highest && ` ${t("detail.nights.most")}`}
                    </td>
                    <td className="text-sm">
                      {t(`moon.short.${getMoonKey(best.interference, moon.illumination)}`)}
                    </td>
                  </>
                ) : (
                  <td colSpan={3} className="text-muted-foreground">
                    {t("detail.nights.none")}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ContentSection>
  );
}
