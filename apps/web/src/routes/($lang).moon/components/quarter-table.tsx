import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { MoonDisc } from "@/components/moon-disc";
import { useLocale } from "@/hooks/use-locale";
import type { MoonQuarterEvent } from "@/lib/astronomy/moon.server";
import type { City } from "@/lib/cities";
import { formatTime, getFormatter } from "@/lib/format-time";

const PHASE_ANGLES = { new: 0, firstQuarter: 90, full: 180, lastQuarter: 270 };

export function QuarterTable({ quarters, city }: { quarters: MoonQuarterEvent[]; city: City }) {
  const { t } = useTranslation(["moon", "sky", "cities"]);
  const { locale } = useLocale();
  const dateFormatter = getFormatter(locale, {
    timeZone: city.timeZone,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const weekdayFormatter = getFormatter(locale, { timeZone: city.timeZone, weekday: "short" });

  return (
    <ContentSection
      title={t("quarters.title")}
      note={t("quarters.note", { city: t(`cities:${city.id}`) })}
    >
      <table aria-label={t("quarters.title")} className="w-full text-left tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
            <th scope="col">{t("quarters.phase")}</th>
            <th scope="col">{t("quarters.date")}</th>
            <th scope="col" className="text-right">
              {t("quarters.time")}
            </th>
          </tr>
        </thead>
        <tbody>
          {quarters.map(({ name, time }) => (
            <tr key={time.toISOString()} className="border-b *:py-3 *:not-last:pr-3">
              <th scope="row" className="font-bold">
                <span className="flex items-center gap-3">
                  <MoonDisc
                    phaseAngle={PHASE_ANGLES[name]}
                    flipped={city.latitude < 0}
                    className="size-6"
                  />
                  <span className="first-letter:uppercase">{t(`sky:moonPhases.${name}`)}</span>
                </span>
              </th>
              <td>
                {dateFormatter.format(time)}{" "}
                <span className="block text-xs text-muted-foreground sm:inline">
                  {weekdayFormatter.format(time)}
                </span>
              </td>
              <td className="text-right">
                <time dateTime={time.toISOString()}>{formatTime(time, locale, city.timeZone)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
}
