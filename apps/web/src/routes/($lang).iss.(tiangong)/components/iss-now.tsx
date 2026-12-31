import { useId } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { getIssPosition, type IssTrack } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import { formatNumber, KM_PER_MILE } from "@/lib/format-number";
import { formatTime } from "@/lib/format-time";

import { useStation } from "../station-context";
import { IssFacts } from "./iss-facts";
import { LivePosition } from "./live-position";

export const NOW_ID = "now";

/**
 * 太空站現在的位置：世界地圖、立體地球與每秒更新的數值。
 * 持續變動的數字不給螢幕報讀器，改讀載入時的一句話與數值；Markdown 版也只有這一份。
 * regionName 是載入時所在的地區，由伺服器提供，因為各瀏覽器內建的國名可能與伺服器不同。
 */
export function IssNow({
  track,
  regionName,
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
  const titleId = useId();
  const time = now.getTime();
  const position = getIssPosition(track, time);
  // 速度取到百位，句中的「約」才名副其實
  const formatSpeed = (speed: number) => formatNumber(Math.round(speed / 100) * 100, locale);

  return (
    <section id={NOW_ID} aria-labelledby={titleId} className="scroll-mt-4">
      <LivePosition track={track} regionName={regionName} now={now} city={city} onReload={onReload}>
        <h2 id={titleId} className="text-2xl font-bold text-balance">
          {t("now.title")}
        </h2>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground lg:max-w-sm">
          {t("now.note")}
        </p>
        <div className="sr-only">
          <p>
            {t("now.answer", {
              station: station.name,
              city: t(`cities:${city.id}`),
              time: formatTime(now, locale, city.timeZone),
              region: regionName,
              altitude: formatNumber(position.altitudeKm, locale),
              altitudeMiles: formatNumber(position.altitudeKm / KM_PER_MILE, locale),
              speed: formatSpeed(position.speedKmh),
              speedMiles: formatSpeed(position.speedKmh / KM_PER_MILE),
            })}
          </p>
          <IssFacts position={position} regionName={regionName} city={city} />
        </div>
      </LivePosition>
    </section>
  );
}
