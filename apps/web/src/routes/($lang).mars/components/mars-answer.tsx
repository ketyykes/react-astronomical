import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { MarsOpposition, MarsStatus } from "@/lib/astronomy/mars.server";
import { formatFullDate } from "@/lib/eclipse-format";

import { formatDistance, formatLightTime, formatMillionMiles } from "./format-mars";

/** 開頭的答案：此刻距離與下一次火星衝，每句都可單獨引用 */
export function MarsAnswer({
  status: { distanceKm, lightTimeSeconds },
  nextOpposition,
}: {
  status: MarsStatus;
  nextOpposition: MarsOpposition;
}) {
  const { t } = useTranslation("mars");
  const { locale } = useLocale();

  return (
    <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
      <p>
        {t("answer.now", {
          distance: formatDistance(t, distanceKm, locale),
          millionMiles: formatMillionMiles(distanceKm, locale),
          lightTime: formatLightTime(t, lightTimeSeconds),
        })}
      </p>
      <p>
        {t("answer.opposition", {
          date: formatFullDate(nextOpposition.time, locale, "UTC"),
          distance: formatDistance(t, nextOpposition.distanceKm, locale),
        })}
      </p>
    </div>
  );
}
