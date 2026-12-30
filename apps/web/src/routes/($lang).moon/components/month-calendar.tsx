import { cn } from "@react-astronomical/ui/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Form, Link, useSearchParams } from "react-router";

import { ContentSection } from "@/components/content-section";
import { MoonDisc } from "@/components/moon-disc";
import { useLocale } from "@/hooks/use-locale";
import type { CalendarDay, MoonMonth } from "@/lib/astronomy/moon.server";
import type { City } from "@/lib/cities";
import { formatTime, getFormatter } from "@/lib/format-time";
import { formatLunarDay } from "@/lib/lunar-format";

import { useDateLink } from "../use-date-link";

const DAY = 86_400_000;
// 1970-01-04 是週日
const FIRST_SUNDAY = 3 * DAY;
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

export function MonthCalendar({
  calendar,
  monthName,
  today,
  tonight,
  selected,
  city,
}: {
  calendar: MoonMonth;
  monthName: string;
  today: string;
  tonight: string;
  // 選擇的日期
  selected: string;
  city: City;
}) {
  const { t } = useTranslation(["moon", "cities"]);
  const { locale } = useLocale();
  const { days, firstWeekday } = calendar;
  const title = t("calendar.title", { month: monthName });
  const weekdayFormatter = getFormatter(locale, { timeZone: "UTC", weekday: "short" });

  // 每列七天，第一列前面留空
  const weeks: CalendarDay[][] = [days.slice(0, 7 - firstWeekday)];
  for (let start = 7 - firstWeekday; start < days.length; start += 7) {
    weeks.push(days.slice(start, start + 7));
  }

  return (
    <ContentSection title={title} note={t("calendar.note", { city: t(`cities:${city.id}`) })}>
      <MonthNavigation calendar={calendar} today={today} selected={selected} />
      <table aria-label={title} className="mt-6 w-full table-fixed text-center tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground">
            {WEEKDAYS.map((weekday) => (
              <th key={weekday} scope="col" className="pb-2 font-normal">
                {weekdayFormatter.format(FIRST_SUNDAY + weekday * DAY)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => (
            <tr key={week[0].date} className="border-b">
              {index === 0 && <BlankCells count={firstWeekday} />}
              {week.map((day) => (
                <DayCell
                  key={day.date}
                  day={day}
                  isSelected={day.date === selected}
                  tonight={tonight}
                  city={city}
                />
              ))}
              {index > 0 && <BlankCells count={7 - week.length} />}
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
}

/** 不用 colSpan 合併，Markdown 版的日期才會對齊星期 */
function BlankCells({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => <td key={index} />);
}

function DayCell({
  day,
  isSelected,
  tonight,
  city,
}: {
  day: CalendarDay;
  isSelected: boolean;
  tonight: string;
  city: City;
}) {
  const { t } = useTranslation(["moon", "sky"]);
  const { t: tLunar } = useTranslation("lunar");
  const { locale } = useLocale();
  const getDateLink = useDateLink(tonight);
  const { date, phase, phaseAngle, illumination, quarter, lunar, festival } = day;
  const percent = Math.round(illumination * 100);

  return (
    <td className="p-0 align-top">
      <Link
        to={getDateLink(date)}
        // 日期與月份的組合非常多，搜尋引擎只需要收錄月相頁
        rel="nofollow"
        aria-current={isSelected ? "date" : undefined}
        className="group flex h-full flex-col items-center py-2 -outline-offset-2 outline-ring hover:bg-muted focus-visible:outline-2 sm:py-3"
      >
        <time
          dateTime={date}
          className="min-w-6 px-1 text-sm leading-6 group-aria-[current=date]:bg-foreground group-aria-[current=date]:font-bold group-aria-[current=date]:text-background"
        >
          {Number(date.slice(-2))}
        </time>{" "}
        {locale === "zh-TW" && (
          <span
            className={cn("text-xs leading-5", festival ? "font-bold" : "text-muted-foreground")}
          >
            {festival ? tLunar(`festivals.${festival}`) : formatLunarDay(tLunar, lunar)}
          </span>
        )}{" "}
        {/* 朔弦望的名稱已寫在下方，圖片名稱不再重複 */}
        <MoonDisc
          phaseAngle={phaseAngle}
          flipped={city.latitude < 0}
          title={
            quarter
              ? t("calendar.quarterDay", { percent })
              : t("calendar.day", { phase: t(`sky:moonPhases.${phase}`), percent })
          }
          className="mt-1 size-8 max-w-full sm:size-10"
        />
        {quarter && (
          <span className="mt-1 text-xs leading-tight">
            <span className="block font-bold first-letter:uppercase">
              {t(`sky:moonPhases.${quarter.name}`)}
            </span>{" "}
            <time dateTime={quarter.time.toISOString()}>
              {formatTime(quarter.time, locale, city.timeZone)}
            </time>
          </span>
        )}
      </Link>
    </td>
  );
}

/** 以連結與 GET 表單切換月份，網址可分享，沒有 JavaScript 也能用 */
function MonthNavigation({
  calendar,
  today,
  selected,
}: {
  calendar: MoonMonth;
  today: string;
  selected: string;
}) {
  const { t } = useTranslation("moon");
  const [searchParams] = useSearchParams();
  const { month, previous, next, first, last } = calendar;
  const currentMonth = today.slice(0, 7);
  const otherParams = [...searchParams].filter(([name]) => name !== "month");

  function getMonthLink(target: string) {
    const params = new URLSearchParams(otherParams);
    // 沒有指定月份時，就是所選日期的月份
    if (!selected.startsWith(target)) params.set("month", target);
    return { search: params.toString() };
  }

  const linkClass =
    "flex h-11 items-center gap-1 border border-input px-3 outline-none not-first:-ml-px hover:bg-muted focus-visible:z-10 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-current:border-foreground aria-current:bg-foreground aria-current:text-background";

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <nav aria-label={t("calendar.navigation")} className="flex flex-wrap print:hidden">
        {previous && (
          <Link to={getMonthLink(previous)} preventScrollReset rel="nofollow" className={linkClass}>
            <ChevronLeft aria-hidden className="size-4" />
            {t("calendar.previous")}
          </Link>
        )}
        <Link
          to={getMonthLink(currentMonth)}
          preventScrollReset
          aria-current={month === currentMonth ? "true" : undefined}
          className={linkClass}
        >
          {t("calendar.current")}
        </Link>
        {next && (
          <Link to={getMonthLink(next)} preventScrollReset rel="nofollow" className={linkClass}>
            {t("calendar.next")}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        )}
      </nav>
      <Form
        method="get"
        preventScrollReset
        className="flex max-w-full min-w-0 flex-wrap items-center gap-2 print:hidden"
      >
        {otherParams.map(([name, value]) => (
          <input key={`${name}=${value}`} type="hidden" name={name} value={value} />
        ))}
        <label htmlFor="month" className="text-sm text-muted-foreground">
          {t("calendar.jump")}
        </label>
        <div className="flex min-w-0">
          {/* 換月份時重新掛載以更新預設值；不支援 month 的瀏覽器會顯示文字欄位 */}
          <input
            key={month}
            id="month"
            name="month"
            type="month"
            min={first}
            max={last}
            pattern="\d{4}-\d{2}"
            placeholder="YYYY-MM"
            required
            defaultValue={month}
            className="h-11 w-46 min-w-0 rounded-none border border-input bg-background px-3 tabular-nums outline-none focus-visible:z-10 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <button
            type="submit"
            className="-ml-px h-11 shrink-0 border border-input px-4 outline-none hover:bg-muted focus-visible:z-10 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {t("calendar.submit")}
          </button>
        </div>
      </Form>
    </div>
  );
}
