import { useId } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { ProbeStatus } from "@/lib/astronomy/probes.server";
import { formatNumber } from "@/lib/format-number";

import { formatDistance } from "./format-probe";
import { LiveDistance } from "./live-distance";

/** 航海家一號與太陽的距離：與地球的距離會隨公轉增減，與太陽的距離則只增不減 */
export function SunOdometer({ probe, now }: { probe: ProbeStatus; now: Date }) {
  const { t } = useTranslation("probes");
  const { locale } = useLocale();
  const titleId = useId();
  const { sunDistanceKm, sunRateKmS } = probe;

  return (
    <section aria-labelledby={titleId} className="border-t pt-8">
      <h2 id={titleId} className="text-2xl font-bold">
        {t("odometer.title")}
      </h2>
      {/* 14 個字元約 7.9em，字級隨視窗縮放以維持一行 */}
      <p className="mt-4 -ml-[0.04em] text-[clamp(2rem,11vw,8.5rem)] leading-none whitespace-nowrap">
        <LiveDistance
          km={sunDistanceKm}
          rateKmS={sunRateKmS}
          now={now}
          spoken={t("odometer.spoken", { distance: formatDistance(t, sunDistanceKm, locale) })}
        />
      </p>
      <p data-md-skip className="mt-4 text-lg text-muted-foreground">
        {t("odometer.rate", { rate: formatNumber(sunRateKmS, locale, 1) })}
      </p>
    </section>
  );
}
