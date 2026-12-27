import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { getIssPosition, type IssTrack } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import { formatNumber, KM_PER_MILE } from "@/lib/format-number";
import { formatTime } from "@/lib/format-time";

import { IssFacts } from "./iss-facts";
import { WorldMap } from "./world-map";

export const NOW_ID = "now";

/**
 * 太空站現在的位置：一句話、世界地圖與數值。
 * regionName 由伺服器提供，因為各瀏覽器內建的國名可能與伺服器不同。
 */
export function IssNow({
  track,
  regionName,
  now,
  city,
}: {
  track: IssTrack;
  regionName: string;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["iss", "cities"]);
  const { locale } = useLocale();
  const time = now.getTime();
  const position = getIssPosition(track, time);
  // 速度取到百位，句中的「約」才名副其實
  const formatSpeed = (speed: number) => formatNumber(Math.round(speed / 100) * 100, locale);

  return (
    <div id={NOW_ID} className="scroll-mt-4">
      <ContentSection title={t("now.title")} note={t("now.note")}>
        <p className="max-w-prose text-lg leading-relaxed text-pretty">
          {t("now.answer", {
            city: t(`cities:${city.id}`),
            time: formatTime(now, locale, city.timeZone),
            region: regionName,
            altitude: formatNumber(position.altitudeKm, locale),
            altitudeMiles: formatNumber(position.altitudeKm / KM_PER_MILE, locale),
            speed: formatSpeed(position.speedKmh),
            speedMiles: formatSpeed(position.speedKmh / KM_PER_MILE),
          })}
        </p>
        <div className="mt-6 space-y-8">
          <WorldMap track={track} time={time} city={city} />
          <IssFacts position={position} regionName={regionName} city={city} />
        </div>
      </ContentSection>
    </div>
  );
}
