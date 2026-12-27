import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import { type GeoPoint, getIssPosition, type IssTrack } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";

import { getRemainingMs, ORBIT_MS } from "../track-range";
import { useTrackReload } from "../use-track-reload";
import { IssFacts } from "./iss-facts";
import { WorldMap } from "./world-map";

/** 所在地區的名稱；離開載入時的地區後才在瀏覽器查表 */
function useRegionName(position: GeoPoint, loaded: { position: GeoPoint; regionName: string }) {
  const { t } = useTranslation("regions");
  const { locale } = useLocale();
  // 地區網格較大，首次渲染也用不到，因此另外下載
  const [region, setRegion] = useState<typeof import("@/lib/world/region")>();

  useEffect(() => {
    void import("@/lib/world/region").then(setRegion);
  }, []);

  if (!region) return loaded.regionName;

  const code = region.getRegionCode(position.latitude, position.longitude);
  if (code === region.getRegionCode(loaded.position.latitude, loaded.position.longitude)) {
    return loaded.regionName;
  }
  return region.getRegionName(t, code, locale);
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
  const { t } = useTranslation("iss");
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
      <WorldMap track={track} time={time} city={city} />
      {isOutdated ? (
        <p className="max-w-prose leading-relaxed text-pretty">{t("now.outdated")}</p>
      ) : (
        <div aria-hidden="true" data-testid="iss-live-facts">
          <IssFacts position={position} regionName={regionName} city={city} />
        </div>
      )}
    </div>
  );
}
