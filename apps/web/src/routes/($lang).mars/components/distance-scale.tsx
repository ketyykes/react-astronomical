import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { MarsOpposition, MarsStatus } from "@/lib/astronomy/mars.server";
import { formatFullDate } from "@/lib/eclipse-format";

import { formatDistance, formatLightTime } from "./format-mars";

// 火星最遠約 4.01 億公里，刻度線留一點餘裕
const SCALE_KM = 4.2e8;
const TICKS = [0, 1, 2, 3, 4];

/** 位置與自身往左位移的比例相同，靠近兩端時文字也不會超出刻度線 */
function getLabelStyle(km: number) {
  const percent = (km / SCALE_KM) * 100;
  return { marginLeft: `${percent}%`, transform: `translateX(-${percent}%)` };
}

/** 依比例畫出地球到火星的距離，並標出下一次火星衝時會縮短到哪裡 */
export function DistanceScale({
  status: { distanceKm, lightTimeSeconds },
  nextOpposition,
}: {
  status: MarsStatus;
  nextOpposition: MarsOpposition;
}) {
  const { t } = useTranslation("mars");
  const { locale } = useLocale();
  const distance = formatDistance(t, distanceKm, locale);
  const opposition = {
    date: formatFullDate(nextOpposition.time, locale, "UTC"),
    distanceAtOpposition: formatDistance(t, nextOpposition.distanceKm, locale),
  };

  return (
    <div
      role="img"
      aria-label={t("scale.label", { distance, ...opposition })}
      className="border-t pt-8 tabular-nums"
    >
      <p className="text-[clamp(2.5rem,9vw,6rem)] leading-none font-bold">{distance}</p>
      <p className="mt-3 text-lg text-muted-foreground">
        {t("scale.signal", { lightTime: formatLightTime(t, lightTimeSeconds) })}
      </p>
      <div className="relative mt-8 text-sm">
        <p className="absolute">{t("scale.earth")}</p>
        <p className="w-fit whitespace-nowrap" style={getLabelStyle(distanceKm)}>
          {t("scale.mars")}
        </p>
      </div>
      <div className="relative mt-2 h-6">
        <span className="absolute inset-x-0 top-1/2 border-t border-foreground/40" />
        <span
          className="absolute top-1/2 left-0 -mt-px border-t-2 border-planet"
          style={{ width: `${(distanceKm / SCALE_KM) * 100}%` }}
        />
        {/* 地球在起點，與火星的實際大小約為 2：1 */}
        <span className="absolute top-0 left-0 size-6 rounded-full bg-foreground" />
        <span
          className="absolute top-1/2 size-3 -translate-1/2 rounded-full border-2 border-planet bg-background"
          style={{ left: `${(nextOpposition.distanceKm / SCALE_KM) * 100}%` }}
        />
        <span
          className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-planet"
          style={{ left: `${(distanceKm / SCALE_KM) * 100}%` }}
        />
      </div>
      <p
        className="mt-2 w-fit text-sm text-balance break-keep"
        style={getLabelStyle(nextOpposition.distanceKm)}
      >
        {t("scale.opposition", opposition)}
      </p>
      <div className="relative mt-4 h-8 border-t text-xs text-muted-foreground">
        {TICKS.map((tick) => (
          <span
            key={tick}
            className="absolute top-0 flex w-0 flex-col items-center gap-1 whitespace-nowrap first:items-start"
            style={{ left: `${((tick * 1e8) / SCALE_KM) * 100}%` }}
          >
            <span className="h-2 border-l" />
            {tick === 0 ? tick : t("scale.tick", { hundredMillionKm: tick, millionKm: tick * 100 })}
          </span>
        ))}
      </div>
    </div>
  );
}
