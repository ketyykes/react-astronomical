import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { StargazingNight } from "@/lib/astronomy/stargazing.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

/** 圖的等效內容，展開後逐時列出 */
export function HourTable({ night, city }: { night: StargazingNight; city: City }) {
  const { t } = useTranslation("stargazing");
  const { locale } = useLocale();

  // 整夜不會全暗的季節，以中間為界分成傍晚與清晨
  const lastDark = night.hours.map(({ isDark }) => isDark).lastIndexOf(true);
  const morning = lastDark === -1 ? night.hours.length / 2 : lastDark;
  function getSkyText(isDark: boolean, index: number): string {
    if (isDark) return t("hours.dark");
    return t(index > morning ? "hours.dawn" : "hours.twilight");
  }

  return (
    <details className="mt-3">
      <summary className="w-fit cursor-pointer py-1 text-sm underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2">
        {t("hours.summary")}
      </summary>
      <table
        aria-label={t("hours.label", { date: formatDate(new Date(night.date), locale, "UTC") })}
        className="mt-3 w-full max-w-md text-left text-sm tabular-nums"
      >
        <thead className="text-muted-foreground">
          <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-2">
            <th scope="col">{t("hours.time")}</th>
            <th scope="col">{t("hours.cloud")}</th>
            <th scope="col">{t("hours.sky")}</th>
            <th scope="col">{t("hours.moon")}</th>
          </tr>
        </thead>
        <tbody>
          {night.hours.map(({ time, cloud, isDark, isMoonUp }, index) => (
            <tr key={time.toISOString()} className="border-b *:py-1.5 *:not-last:pr-2">
              <th scope="row" className="font-normal">
                {formatTime(time, locale, city.timeZone)}
              </th>
              <td>{cloud === null ? t("hours.noData") : `${Math.round(cloud)}%`}</td>
              <td>{getSkyText(isDark, index)}</td>
              <td>{t(isMoonUp ? "hours.moonUp" : "hours.moonDown")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
