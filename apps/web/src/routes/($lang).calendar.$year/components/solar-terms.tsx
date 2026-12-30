import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { CurrentSolarTerms, SolarTerm } from "@/lib/astronomy/solar-terms.server";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate, formatTime, getDaysBetween } from "@/lib/format-time";

/** 一年的二十四節氣；今年的先寫今天是什麼節氣、下一個是哪天 */
export function SolarTerms({
  year,
  terms,
  today,
  currentTerms,
  city,
}: {
  year: number;
  terms: SolarTerm[];
  today: string;
  currentTerms: CurrentSolarTerms | null;
  city: City;
}) {
  const { t } = useTranslation(["calendar", "cities"]);
  const { locale } = useLocale();

  function getNowTexts({ current, next }: CurrentSolarTerms): string[] {
    const days = getDaysBetween(today, next.date);
    // 和這一頁不同年的寫出年份
    const getValues = ({ id, time, date }: CurrentSolarTerms["next"]) => ({
      name: t(`solarTerms.names.${id}`),
      date: (date.startsWith(String(year)) ? formatDate : formatFullDate)(
        time,
        locale,
        city.timeZone,
      ),
      time: formatTime(time, locale, city.timeZone),
    });
    return [
      t(`solarTerms.now.${current.date === today ? "today" : "since"}`, getValues(current)),
      t(`solarTerms.now.${days === 1 ? "tomorrow" : "next"}`, { ...getValues(next), days }),
    ];
  }

  return (
    <div id="solar-terms" className="scroll-mt-4">
      <ContentSection
        title={t("solarTerms.title", { year })}
        note={t("solarTerms.note", { city: t(`cities:${city.id}`) })}
      >
        {currentTerms && (
          <p className="mb-6 max-w-prose text-lg leading-relaxed text-pretty tabular-nums">
            {getNowTexts(currentTerms).join(locale === "en" ? " " : "")}
          </p>
        )}
        <ol className="grid gap-x-8 border-t border-foreground tabular-nums sm:grid-cols-2">
          {terms.map(({ id, time }) => (
            <li
              key={id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 border-b py-2"
            >
              <span className="font-bold">
                {t(`solarTerms.names.${id}`)}{" "}
                {time.getTime() === currentTerms?.current.time.getTime() && (
                  <span className="ml-1 text-sm font-normal text-primary">
                    {t("solarTerms.current")}
                  </span>
                )}
              </span>{" "}
              <time dateTime={time.toISOString()}>
                {formatDate(time, locale, city.timeZone)} {formatTime(time, locale, city.timeZone)}
              </time>
            </li>
          ))}
        </ol>
      </ContentSection>
    </div>
  );
}
