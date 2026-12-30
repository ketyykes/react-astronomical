import { useTranslation } from "react-i18next";

import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import { type GeoPoint, getIssPosition, type IssTrack, ORBIT_MS } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";
import { getRegionCode, getRegionName } from "@/lib/world/region";

import { useStation } from "../station-context";
import { getRemainingMs } from "../track-range";
import { useTrackReload } from "../use-track-reload";
import { IssFacts } from "./iss-facts";
import { WorldMap } from "./world-map";

/** 所在地區的名稱；仍在載入時的地區就沿用伺服器的名稱，因為各瀏覽器內建的國名可能與伺服器不同 */
function useRegionName(position: GeoPoint, loaded: { position: GeoPoint; regionName: string }) {
  const { t } = useTranslation("regions");
  const { locale } = useLocale();

  const code = getRegionCode(position.latitude, position.longitude);
  if (code === getRegionCode(loaded.position.latitude, loaded.position.longitude)) {
    return loaded.regionName;
  }
  return getRegionName(t, code, locale);
}

/** 每秒更新的位置、地圖與數值；軌跡快用完時以 onReload 重新取得 */
export function LivePosition({
  track,
  regionName: loadedRegionName,
  now,
  city,
  onReload,
}: {
  track: IssTrack;
  regionName: string;
  now: Date;
  city: City;
  onReload: () => Promise<void>;
}) {
  const { t } = useTranslation(["iss", "cities"]);
  const { locale } = useLocale();
  const station = useStation();
  const time = now.getTime() + useElapsedMs(now);
  const position = getIssPosition(track, time);
  const regionName = useRegionName(position, {
    position: getIssPosition(track, now.getTime()),
    regionName: loadedRegionName,
  });

  const remainingMs = getRemainingMs(track, time);
  useTrackReload(remainingMs < ORBIT_MS, onReload);
  // 裝置睡眠很久或一直連不上時，手上的軌跡會用完，不能把最後的位置當成現在的位置
  const isOutdated = remainingMs < 0;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        {/* 地區名稱長短不一，預留最長時的行數，地圖才不會上下跳動 */}
        <div className="min-h-[2lh] max-[22rem]:min-h-[3lh] leading-relaxed text-pretty">
          {isOutdated ? (
            <p>{t("now.outdated")}</p>
          ) : (
            <p aria-hidden="true" data-testid="iss-live-answer">
              {t("now.liveAnswer", {
                station: station.name,
                city: t(`cities:${city.id}`),
                time: formatTime(new Date(time), locale, city.timeZone),
                region: regionName,
              })}
            </p>
          )}
        </div>
        <WorldMap track={track} time={time} city={city} />
      </div>
      {!isOutdated && (
        <div aria-hidden="true" data-testid="iss-live-facts">
          <IssFacts position={position} regionName={regionName} city={city} />
        </div>
      )}
    </div>
  );
}
