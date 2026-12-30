import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { MarsOpposition, MarsStatus } from "@/lib/astronomy/mars.server";
import { formatFullDate } from "@/lib/format-time";

import { formatDistance, formatLightTime, formatMillionMiles } from "./format-mars";

/** 開頭的答案：此刻距離與下一次火星衝，每句都可單獨引用 */
export function MarsAnswer({
  status: { distanceKm, lightTimeSeconds },
  nextOpposition,
}: {
  status: MarsStatus;
  nextOpposition: MarsOpposition;
}) {
  const { t } = useTranslation(["mars", "mars-landings"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty lg:row-span-2">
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
      <Link
        to={getCityPath("/mars-landings")}
        className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      >
        {t("mars-landings:link")}
      </Link>
    </div>
  );
}
