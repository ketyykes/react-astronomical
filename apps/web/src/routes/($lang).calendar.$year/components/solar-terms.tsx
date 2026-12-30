import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { SolarTermId } from "@/lib/astronomy/solar-terms.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

/** 一年的二十四節氣 */
export function SolarTerms({
  year,
  terms,
  city,
}: {
  year: number;
  terms: { id: SolarTermId; time: Date }[];
  city: City;
}) {
  const { t } = useTranslation(["calendar", "cities"]);
  const { locale } = useLocale();

  return (
    <ContentSection
      title={t("solarTerms.title", { year })}
      note={t("solarTerms.note", { city: t(`cities:${city.id}`) })}
    >
      <ol className="grid gap-x-8 border-t border-foreground tabular-nums sm:grid-cols-2">
        {terms.map(({ id, time }) => (
          <li
            key={id}
            className="flex flex-wrap items-baseline justify-between gap-x-4 border-b py-2"
          >
            <span className="font-bold">{t(`solarTerms.names.${id}`)}</span>{" "}
            <time dateTime={time.toISOString()}>
              {formatDate(time, locale, city.timeZone)} {formatTime(time, locale, city.timeZone)}
            </time>
          </li>
        ))}
      </ol>
    </ContentSection>
  );
}
