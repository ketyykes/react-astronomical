import { cn } from "@react-astronomical/ui/lib/utils";
import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { formatDate, getFormatter } from "@/lib/format-time";
import { getShareImage } from "@/lib/share-image";

import type { HistoryListItem } from "../history-page.server";

/** 來源網站的名稱；維基百科的名稱依語言而異，在語系檔 */
const SOURCE_NAMES: Record<string, string> = {
  "www.nasa.gov": "NASA",
  "science.nasa.gov": "NASA",
  "global.jaxa.jp": "JAXA",
  "www.eso.org": "ESO",
  "www.eoportal.org": "eoPortal",
  "www.isro.gov.in": "ISRO",
  "www.ligo.caltech.edu": "LIGO",
  "www.asc-csa.gc.ca": "CSA",
};

function groupByMonth(events: HistoryListItem[]): HistoryListItem[][] {
  return Array.from({ length: 12 }, (_, index) =>
    events.filter(({ date }) => Number(date.slice(5, 7)) === index + 1),
  );
}

/** 依月份列出整年的大事；月份連結黏在畫面上方，桌面則在左欄 */
export function HistoryYear({
  list,
  marked,
}: {
  // HistoryListItem[] 的 JSON
  list: string;
  // 要標示的大事：今天的，或下一則
  marked: { ids: string[]; label: string };
}) {
  const { t } = useTranslation("history");
  const { locale } = useLocale();
  const titleId = useId();
  const months = useMemo(() => groupByMonth(JSON.parse(list)), [list]);
  const getMonthName = (index: number, month: "long" | "short") =>
    getFormatter(locale, { timeZone: "UTC", month }).format(Date.UTC(2000, index));

  return (
    <section
      aria-labelledby={titleId}
      className="gap-x-12 border-t pt-8 lg:grid lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr] print:block print:pt-4"
    >
      <div>
        <h2 id={titleId} className="text-2xl font-bold">
          {t("list.title")}
        </h2>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground lg:max-w-xs">
          {t("list.note")}
        </p>
      </div>
      <nav
        aria-label={t("list.months")}
        className="sticky top-0 z-10 -mx-4 mt-6 border-b bg-background sm:-mx-6 lg:top-8 lg:mx-0 lg:max-w-xs lg:self-start lg:border-b-0 print:hidden"
      >
        {/* 手機的右側淡出，看得出還可以捲動；清單尾端留白，捲到底時不會淡掉十二月 */}
        <div className="overflow-x-auto [scrollbar-width:none] max-sm:mask-[linear-gradient(to_right,black_calc(100%-3rem),transparent)]">
          <ul className="flex w-max pr-12 pl-1 sm:px-3 lg:-ml-3 lg:grid lg:w-auto lg:grid-cols-4 lg:px-0">
            {months.map((_, index) => (
              <li key={index}>
                <a
                  href={`#month-${index + 1}`}
                  className="flex h-11 min-w-11 items-center px-3 text-sm whitespace-nowrap text-muted-foreground tabular-nums underline-offset-4 -outline-offset-2 outline-ring hover:text-foreground hover:underline focus-visible:outline-2"
                >
                  {getMonthName(index, "short")}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div className="mt-8 space-y-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 print:mt-4 print:columns-2 print:gap-x-6 print:space-y-4">
        {months.map((events, index) => (
          <div key={index}>
            <h3
              id={`month-${index + 1}`}
              className="scroll-mt-16 text-xl lg:scroll-mt-8 print:break-after-avoid"
            >
              {getMonthName(index, "long")}
            </h3>
            {/* 連結的樣式寫在這裡而不是每一個連結上，整頁可少幾 KB */}
            <ol className="mt-2 border-t border-foreground [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 [&_a]:outline-ring [&_a:focus-visible]:outline-2 [&_a:hover]:decoration-current">
              {events.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  label={marked.ids.includes(event.id) ? marked.label : null}
                />
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}

function EventRow({ event, label }: { event: HistoryListItem; label: string | null }) {
  const { t } = useTranslation("history");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { id, date, title, description, source, path } = event;
  const { hostname } = new URL(source);
  // 分享圖的頁名依路徑選取，不含查詢參數
  const relatedTitle = path && getShareImage(path.split("?")[0], locale).title;

  return (
    <li
      id={id}
      className={cn(
        "relative grid scroll-mt-12 grid-cols-[4.5rem_1fr] gap-x-3 border-b py-4 sm:grid-cols-[6rem_1fr] lg:scroll-mt-4 print:grid-cols-[4rem_1fr] print:break-inside-avoid print:py-2",
        // 今天或下一則在左側多一條細線
        label && "before:absolute before:inset-y-4 before:-left-3 before:w-px before:bg-primary",
      )}
    >
      <time dateTime={date} className="tabular-nums">
        {formatDate(new Date(date), locale, "UTC", "short")}{" "}
        <span className="block text-sm text-muted-foreground">{date.slice(0, 4)}</span>
      </time>{" "}
      <div className="space-y-1.5">
        {label && <p className="text-sm text-primary">{label}</p>}
        <p className="font-bold text-pretty">
          <a href={`#${id}`}>{title}</a>
        </p>
        <p className="text-sm leading-relaxed text-pretty">{description}</p>
        <p className="flex flex-wrap gap-x-5 text-sm text-muted-foreground">
          <span className="py-1">
            {t("list.source")}
            <a href={source} rel="noreferrer">
              {SOURCE_NAMES[hostname] ?? t("list.wikipedia")}
            </a>
          </span>
          {path && (
            <span className="py-1 print:hidden">
              {t("list.related")}
              <Link to={getCityPath(path)}>{relatedTitle}</Link>
            </span>
          )}
        </p>
      </div>
    </li>
  );
}
