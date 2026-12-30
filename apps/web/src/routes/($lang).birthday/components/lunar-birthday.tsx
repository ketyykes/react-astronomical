import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { BirthdaySky } from "@/lib/astronomy/birthday.server";
import { formatFullDate, getFormatter } from "@/lib/format-time";
import { formatLunarDate, formatLunarMonth } from "@/lib/lunar-format";

export const LUNAR_BIRTHDAY_ID = "lunar-birthday";

/** 農曆生日、接下來幾次的國曆日期，以及國曆與農曆生日落在同一天的年份；today 是城市當地的今天 */
export function LunarBirthday({ sky, today }: { sky: BirthdaySky; today: string }) {
  const { t } = useTranslation("birthday");
  const { t: tLunar } = useTranslation("lunar");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { lunar, upcoming, sameDays, lastYear } = sky.lunarBirthday;

  const formatDay = (date: string) =>
    t("lunar.day", {
      date: formatFullDate(new Date(date), locale, "UTC"),
      weekday: getFormatter(locale, { timeZone: "UTC", weekday: "long" }).format(new Date(date)),
    });
  // 三十日出生，遇到只有 29 天的月份時標明
  const getNote = (isShortMonth: boolean) => (isShortMonth ? t("lunar.shortMonth") : "");

  const [next, ...later] = upcoming;
  const nextSameDay = sameDays.find(({ date }) => date >= today);
  const isHundred = lastYear === Number(sky.date.slice(0, 4)) + 100;
  const until = t(isHundred ? "lunar.sameDay.untilHundred" : "lunar.sameDay.untilData", {
    year: lastYear,
  });

  function formatSameDays(): string {
    const items = sameDays.map(({ date, age, isShortMonth }) =>
      t(isShortMonth ? "lunar.sameDay.shortItem" : "lunar.sameDay.item", {
        count: age,
        year: date.slice(0, 4),
      }),
    );
    return new Intl.ListFormat(locale).format(items);
  }

  const rules: string[] = [];
  if (lunar.isLeap) {
    const month = formatLunarMonth(tLunar, { ...lunar, isLeap: false });
    rules.push(t("lunar.leap", { month, leapMonth: formatLunarMonth(tLunar, lunar) }));
  }
  if (lunar.day === 30) rules.push(t("lunar.thirtieth"));
  rules.push(t("lunar.midnight"));

  return (
    <div id={LUNAR_BIRTHDAY_ID} className="scroll-mt-4">
      <ContentSection title={t("lunar.title")} note={t("lunar.note")}>
        <h3 className="text-3xl font-bold text-balance sm:text-4xl">
          {t("lunar.date", { lunar: formatLunarDate(tLunar, lunar) })}
        </h3>
        {next && (
          <p className="mt-3 max-w-prose text-lg leading-relaxed text-pretty">
            {next.date === today ? (
              t("lunar.today", { note: getNote(next.isShortMonth) })
            ) : (
              <Trans
                t={t}
                i18nKey="lunar.next"
                values={{ date: formatDay(next.date), note: getNote(next.isShortMonth) }}
                components={{ day: <time dateTime={next.date} /> }}
              />
            )}
          </p>
        )}
        {later.length > 0 && (
          <>
            <h4 className="mt-8 font-bold">{t("lunar.later")}</h4>
            <ul className="mt-3 border-t border-foreground">
              {later.map(({ date, isShortMonth }) => (
                <li key={date} className="border-b py-3 tabular-nums">
                  <time dateTime={date}>{formatDay(date)}</time>
                  <span className="text-muted-foreground">{getNote(isShortMonth)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <h4 className="mt-8 font-bold">{t("lunar.sameDay.title")}</h4>
        <div className="mt-2 max-w-prose space-y-3 leading-relaxed text-pretty">
          {nextSameDay && (
            <p>
              {t(nextSameDay.date === today ? "lunar.sameDay.today" : "lunar.sameDay.next", {
                date: formatFullDate(new Date(nextSameDay.date), locale, "UTC"),
                note: getNote(nextSameDay.isShortMonth),
                count: nextSameDay.age,
              })}
            </p>
          )}
          <p>
            {sameDays.length > 0
              ? t("lunar.sameDay.all", { until, count: sameDays.length, list: formatSameDays() })
              : t("lunar.sameDay.none", { until })}
          </p>
          <p>
            <Link
              to={getCityPath(`/moon?date=${sky.date}`)}
              className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
            >
              {t("lunar.moonLink")}
            </Link>
          </p>
        </div>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          {rules.join(locale === "en" ? " " : "")}
        </p>
      </ContentSection>
    </div>
  );
}
