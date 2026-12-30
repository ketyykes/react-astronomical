import { useTranslation } from "react-i18next";

import { MoonDisc } from "@/components/moon-disc";
import { useLocale } from "@/hooks/use-locale";
import { formatMoonDistance } from "@/lib/format-moon-distance";
import { formatDate } from "@/lib/format-time";

import type { MoonYearPage } from "../moon-year-page.server";

/** 依實際看到的比例，並排年度最大與最小的滿月 */
export function MoonComparison({ page }: { page: MoonYearPage }) {
  const { t } = useTranslation("moon-year");
  const { locale } = useLocale();
  const { largest, smallest, city } = page;
  // 看起來的大小和距離成反比
  const ratio = largest.distanceKm / smallest.distanceKm;

  return (
    <figure>
      <div className="grid grid-cols-2 gap-6 sm:gap-10">
        {(
          [
            ["largest", largest, 1],
            ["smallest", smallest, ratio],
          ] as const
        ).map(([key, { date, distanceKm }, size]) => (
          <div key={key} className="text-center">
            <div className="flex aspect-square items-center justify-center">
              <div style={{ width: `${size * 100}%` }}>
                <MoonDisc
                  phaseAngle={180}
                  flipped={city.latitude < 0}
                  detailed
                  className="w-full"
                />
              </div>
            </div>
            <p className="mt-4 font-bold">{t(`compare.${key}`)}</p>
            <p className="text-sm text-muted-foreground tabular-nums">
              <span className="block">{formatDate(new Date(date), locale, "UTC", "short")}</span>{" "}
              {t("compare.distance", { distance: formatMoonDistance(distanceKm, locale) })}
            </p>
          </div>
        ))}
      </div>
      <figcaption className="mx-auto mt-6 max-w-prose text-center text-sm leading-relaxed text-balance text-muted-foreground">
        {t("compare.note", { percent: Math.round((1 / ratio - 1) * 100) })}
      </figcaption>
    </figure>
  );
}
