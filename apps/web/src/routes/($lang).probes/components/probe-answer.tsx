import { Trans, useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { ProbeStatus } from "@/lib/astronomy/probes.server";

import { formatAu, formatBillionMiles, formatDistance, formatLightTime } from "./format-probe";
import { NasaLink } from "./nasa-link";

const SECONDS_PER_DAY = 86_400;

/** 開頭的答案：離地球最遠的人造物體，每句都可單獨引用 */
export function ProbeAnswer({ probe }: { probe: ProbeStatus }) {
  const { t } = useTranslation("probes");
  const { locale } = useLocale();
  const { earthDistanceKm, lightTimeSeconds } = probe;
  const isBeyondLightDay = lightTimeSeconds > SECONDS_PER_DAY;

  return (
    <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
      <p>
        {t("answer.farthest", {
          distance: formatDistance(t, earthDistanceKm, locale),
          billionMiles: formatBillionMiles(earthDistanceKm, locale),
          au: formatAu(t, earthDistanceKm, locale),
          lightTime: formatLightTime(t, lightTimeSeconds),
        })}
      </p>
      <p>
        <Trans
          t={t}
          i18nKey={isBeyondLightDay ? "answer.beyondLightDay" : "answer.withinLightDay"}
          components={{
            nasa: (
              <NasaLink href="https://www.nasa.gov/news-release/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/" />
            ),
          }}
        />
      </p>
    </div>
  );
}
