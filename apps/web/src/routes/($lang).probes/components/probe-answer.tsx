import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { ProbeStatus } from "@/lib/astronomy/probes.server";

import { formatAu, formatBillionMiles, formatDistance, formatLightTime } from "./format-probe";

/** 開頭的答案：離地球最遠的人造物體，每句都可單獨引用 */
export function ProbeAnswer({ probe }: { probe: ProbeStatus }) {
  const { t } = useTranslation("probes");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { earthDistanceKm, lightTimeSeconds } = probe;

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
          i18nKey="answer.beyondLightDay"
          components={{
            nasa: (
              <SourceLink href="https://www.nasa.gov/news-release/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/" />
            ),
          }}
        />
      </p>
      <p>
        <Trans
          t={t}
          i18nKey="answer.landings"
          components={{
            moon: (
              <Link
                to={getCityPath("/moon-landings")}
                className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
            mars: (
              <Link
                to={getCityPath("/mars-landings")}
                className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
            history: (
              <Link
                to={getCityPath("/history")}
                className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
    </div>
  );
}
