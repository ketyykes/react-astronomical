import { cn } from "@react-astronomical/ui/lib/utils";
import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import { type GeoPoint, getIssPosition, type IssTrack, ORBIT_MS } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";
import { getRegionCode, getRegionName } from "@/lib/world/region";

import { useStation } from "../station-context";
import { getRemainingMs } from "../track-range";
import { useStationGlobe } from "../use-station-globe";
import { useTrackReload } from "../use-track-reload";
import { IssFacts } from "./iss-facts";
import { type GlobeMarkers, StationGlobe } from "./station-globe";
import { WorldMap } from "./world-map";

// 上下緣淡入區塊的底色
const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 8%, #000 90%, transparent)",
};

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

/**
 * 每秒更新的位置、地圖與數值；軌跡快用完時以 onReload 重新取得。
 * children 是標題與說明。特效開啟時右側是立體地球，其餘移到左側；關閉時地圖與數值在右側
 */
export function LivePosition({
  track,
  regionName: loadedRegionName,
  now,
  city,
  onReload,
  children,
}: {
  track: IssTrack;
  regionName: string;
  now: Date;
  city: City;
  onReload: () => Promise<void>;
  children: ReactNode;
}) {
  const { t } = useTranslation(["iss", "cities"]);
  const { locale } = useLocale();
  const station = useStation();
  const stageRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<GlobeMarkers>(null);
  const currentTime = now.getTime() + useElapsedMs(now);
  const globe = useStationGlobe(stageRef, areaRef, {
    track,
    time: currentTime,
    city,
    onDraw: (scene) => markersRef.current?.place(scene),
  });
  const { time, isPlaying } = globe;
  const position = getIssPosition(track, time);
  const regionName = useRegionName(position, {
    position: getIssPosition(track, now.getTime()),
    regionName: loadedRegionName,
  });

  const remainingMs = getRemainingMs(track, currentTime);
  useTrackReload(remainingMs < ORBIT_MS, onReload);
  // 裝置睡眠很久或一直連不上時，手上的軌跡會用完，不能把最後的位置當成現在的位置
  const isOutdated = remainingMs < 0;
  // 沒有立體地球可看時，維持特效關閉的版面；訪客自己選擇開啟時，裝置再慢也繼續顯示
  const hasGlobe = (globe.isLive || !globe.isUnavailable) && !isOutdated;

  const answer = t("now.liveAnswer", {
    station: station.name,
    city: t(`cities:${city.id}`),
    time: formatTime(new Date(time), locale, city.timeZone),
    region: regionName,
  });

  return (
    <DeepSpace
      placement="middle"
      isLive={globe.isLive && hasGlobe}
      backdrop={
        <>
          <div
            ref={stageRef}
            style={MASK}
            className={cn("absolute inset-0", !hasGlobe && "hidden")}
          />
          {/* 寬螢幕的文字在左邊，那裡的星空要暗一點才好讀 */}
          <div
            aria-hidden
            className="absolute inset-0 hidden bg-linear-to-r from-background/80 from-25% to-transparent to-50% lg:block"
          />
        </>
      }
      className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr]"
    >
      <div className={cn("lg:row-span-3", hasGlobe && "lg:effects:row-span-1")}>{children}</div>
      {/* 地區名稱長短不一，預留最長時的行數，地圖才不會上下跳動 */}
      <div className="min-h-[2lh] max-[22rem]:min-h-[3lh] leading-relaxed text-pretty lg:-mb-4">
        {isOutdated ? (
          <p>{t("now.outdated")}</p>
        ) : (
          <p aria-hidden="true" data-testid="iss-live-answer">
            {isPlaying ? t("now.globe.playing", { answer }) : answer}
          </p>
        )}
      </div>
      <StationGlobe
        ref={markersRef}
        areaRef={areaRef}
        globe={globe}
        city={city}
        className={cn(
          "hidden",
          hasGlobe &&
            "effects:flex max-lg:effects:*:first:aspect-square sm:max-lg:effects:*:first:aspect-3/2 lg:effects:col-start-2 lg:effects:row-span-4 lg:effects:row-start-1",
        )}
      />
      <div className={cn(hasGlobe && "effects:order-1 lg:effects:order-none")}>
        <WorldMap track={track} time={time} city={city} />
      </div>
      {!isOutdated && (
        <div aria-hidden="true" data-testid="iss-live-facts">
          <IssFacts position={position} regionName={regionName} city={city} />
        </div>
      )}
    </DeepSpace>
  );
}
