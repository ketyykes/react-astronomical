import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import type { CityId } from "@/lib/cities";
import { getPercent } from "@/lib/eclipse-format";

import type { CityVisibility, EclipseSummary } from "../eclipse-details.server";
import { LocalTime } from "./local-time";

export function CityTable({
  type,
  cities,
  currentId,
}: {
  type: EclipseSummary["type"];
  cities: CityVisibility[];
  currentId: CityId;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  // 台灣的城市都看不到時合併成一列，看得到的才不會被擠到下面
  const taiwan = cities.filter(({ timeZone }) => timeZone === "Asia/Taipei");
  const isTaiwanHidden = taiwan.every(({ visibility }) => visibility === "none");
  const isTaiwanCurrent = taiwan.some(({ id }) => id === currentId);
  const rows = isTaiwanHidden ? cities.filter((city) => !taiwan.includes(city)) : cities;

  if (cities.every(({ visibility }) => visibility === "none")) {
    return (
      <ContentSection title={t("detail.cities.title")}>
        <p className="leading-relaxed text-pretty">{t("detail.cities.none")}</p>
      </ContentSection>
    );
  }

  return (
    <ContentSection
      title={t("detail.cities.title")}
      note={t(type === "solar" ? "detail.cities.noteSolar" : "detail.cities.noteLunar")}
    >
      <table aria-label={t("detail.cities.title")} className="w-full text-left tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
            <th scope="col">{t("detail.cities.city")}</th>
            <th scope="col">{t("detail.cities.visibility")}</th>
            <th scope="col">{t("detail.cities.bestTime")}</th>
          </tr>
        </thead>
        <tbody>
          {isTaiwanHidden && (
            <tr
              className={cn(
                "border-b text-muted-foreground *:py-3 *:align-baseline *:not-last:pr-3",
                isTaiwanCurrent && "font-bold",
              )}
            >
              <th
                scope="row"
                aria-current={isTaiwanCurrent ? "true" : undefined}
                className={cn(!isTaiwanCurrent && "font-normal")}
              >
                {t("detail.cities.taiwan")}
              </th>
              <td colSpan={2}>{t("list.visibility.none")}</td>
            </tr>
          )}
          {rows.map(({ id, timeZone, visibility, obscuration, time }) => (
            <tr
              key={id}
              className={cn(
                "border-b *:align-baseline *:not-last:pr-3",
                !time && "text-muted-foreground",
                id === currentId && "font-bold",
              )}
            >
              <th
                scope="row"
                className={cn("whitespace-nowrap", id !== currentId && "font-normal")}
              >
                <Link
                  to={{ search: `?city=${id}` }}
                  aria-current={id === currentId ? "true" : undefined}
                  className="block py-3 underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                >
                  {t(`cities:${id}`)}
                </Link>
              </th>
              <td className="py-3">
                {t(`list.visibility.${visibility}`, { percent: getPercent(obscuration) })}
              </td>
              <td className="py-3">{time && <LocalTime time={time} timeZone={timeZone} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
}
