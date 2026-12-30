import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { GeoPoint } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import { formatDuration, getPercent } from "@/lib/eclipse-format";
import { type BesselianElements, getLocalCircumstances } from "@/lib/eclipse-map/besselian";
import { formatTime, toWholeMinute } from "@/lib/format-time";

import type { EclipseView } from "../eclipse-details.server";
import { getPlaceName } from "../eclipse-text";

/** 標記所在地點看到的情形 */
export function PlaceView({
  elements,
  place,
  isCity,
  city,
  cityView,
}: {
  elements: BesselianElements;
  place: GeoPoint;
  isCity: boolean;
  city: City;
  cityView: EclipseView | null;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const cityName = t(`cities:${city.id}`);
  const local = getLocalCircumstances(elements, place.latitude, place.longitude);
  const view = local.kind === "none" ? null : local;

  // 全食或環食階段中太陽在地平線上的秒數
  let fullSeconds =
    view?.totalBegin && view.totalEnd
      ? (Math.min(view.totalEnd, view.visibleEnd) - Math.max(view.totalBegin, view.visibleBegin)) /
        1000
      : 0;

  // 所選城市沿用頁面上方的時刻與長度，避免四捨五入後差一點
  if (isCity && cityView) fullSeconds = cityView.fullSeconds;
  const times =
    isCity && cityView
      ? cityView
      : view && {
          begin: toWholeMinute(view.visibleBegin),
          best: toWholeMinute(view.peak),
          end: toWholeMinute(view.visibleEnd),
        };

  function getResult(): string {
    if (local.kind === "none") {
      return t(local.isNight ? "detail.map.view.night" : "detail.map.view.outside");
    }
    if (local.kind !== "partial") {
      return t(`detail.map.view.${local.kind}`, {
        duration: formatDuration(t, "solar", fullSeconds),
      });
    }
    return t("detail.map.view.partial", { percent: getPercent(local.obscuration) });
  }

  function getCut(): string {
    const rises = view !== null && view.visibleBegin > view.begin;
    const sets = view !== null && view.visibleEnd < view.end;
    if (rises && sets) return t("detail.map.view.risesAndSets");
    if (rises) return t("detail.map.view.rises");
    if (sets) return t("detail.map.view.sets");
    return "";
  }

  return (
    <div className="space-y-4 max-lg:border-t max-lg:pt-4">
      <div
        role="status"
        aria-live="polite"
        className="min-h-28 space-y-1 max-sm:[:lang(en)_&]:min-h-40 lg:max-xl:[:lang(en)_&]:min-h-40"
      >
        <p className="text-sm text-muted-foreground tabular-nums">
          {isCity && `${cityName} · `}
          {getPlaceName(t, place)}
        </p>
        <p className="text-lg leading-relaxed font-bold text-pretty">{getResult()}</p>
        <p className="text-sm text-muted-foreground">{getCut()}</p>
      </div>
      {/* 看不到時只寫原因 */}
      {view && times && (
        <>
          <table className="w-full table-fixed text-left tabular-nums">
            <caption className="sr-only">{t("detail.map.view.caption")}</caption>
            <thead className="text-sm text-muted-foreground">
              <tr className="border-b">
                <td className="w-1/4" />
                <th scope="col" className="py-2 font-normal">
                  {t("detail.map.universalTime")}
                </th>
                <th scope="col" className="py-2 font-normal">
                  {t("detail.phases.cityTime", { city: cityName })}
                </th>
              </tr>
            </thead>
            <tbody>
              {(["begin", "best", "end"] as const).map((key) => (
                <tr key={key} className="border-b">
                  <th scope="row" className="py-2 text-sm font-normal text-muted-foreground">
                    {t(`detail.map.view.${key}`)}
                  </th>
                  <td className="py-2">{formatTime(times[key], locale, "UTC")}</td>
                  <td className="py-2">{formatTime(times[key], locale, city.timeZone)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="grid grid-cols-2 gap-x-4 tabular-nums">
            <div>
              <dt className="text-sm text-muted-foreground">
                {t("detail.simulation.coverage.solar")}
              </dt>
              <dd className="mt-1 text-lg">{getPercent(view.obscuration)}%</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{t("detail.map.view.altitude")}</dt>
              <dd className="mt-1 text-lg">{Math.round(view.altitude)}°</dd>
            </div>
          </dl>
        </>
      )}
    </div>
  );
}
