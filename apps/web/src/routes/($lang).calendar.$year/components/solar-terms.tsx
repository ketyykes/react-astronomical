import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { CurrentSolarTerms, SolarTerm } from "@/lib/astronomy/solar-terms.server";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate, formatTime, getDaysBetween } from "@/lib/format-time";

type DatedTerm = CurrentSolarTerms["next"];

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

  const note = [t("solarTerms.note", { city: t(`cities:${city.id}`) })];
  // 南半球的季節相反，「今天是夏至」會和當地白天最短矛盾
  if (city.latitude < 0) note.push(t("solarTerms.southern"));

  /** key 是 solarTerms.now 底下的句子 */
  function getNowText(key: "today" | "since" | "tomorrow" | "next", term: DatedTerm) {
    const { id, time, date } = term;
    // 和這一頁不同年的寫出年份
    const format = date.startsWith(String(year)) ? formatDate : formatFullDate;
    return (
      <Trans
        t={t}
        i18nKey={`solarTerms.now.${key}`}
        values={{
          name: t(`solarTerms.names.${id}`),
          date: format(time, locale, city.timeZone),
          time: formatTime(time, locale, city.timeZone),
          days: getDaysBetween(today, date),
        }}
        components={{ nowrap: <span className="whitespace-nowrap" /> }}
      />
    );
  }

  return (
    <div id="solar-terms" className="scroll-mt-4">
      <ContentSection
        title={t("solarTerms.title", { year })}
        note={note.join(locale === "en" ? " " : "")}
      >
        {currentTerms && (
          <p className="mb-6 max-w-prose text-lg leading-relaxed text-pretty tabular-nums">
            {getNowText(
              currentTerms.current.date === today ? "today" : "since",
              currentTerms.current,
            )}
            {locale === "en" && " "}
            {getNowText(
              getDaysBetween(today, currentTerms.next.date) === 1 ? "tomorrow" : "next",
              currentTerms.next,
            )}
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
