import { cn } from "@react-astronomical/ui/lib/utils";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { formatDate, getFormatter } from "@/lib/format-time";
import { getShareImage } from "@/lib/share-image";

import type { HistoryListItem } from "../history-page.server";

/** 來源網站的名稱；維基百科的名稱依語言而異，在語系檔 */
const SOURCE_NAMES: Record<string, string> = {
  "www.nasa.gov": "NASA",
  "science.nasa.gov": "NASA",
  "www.eso.org": "ESO",
  "www.eoportal.org": "eoPortal",
  "www.isro.gov.in": "ISRO",
  "www.asc-csa.gc.ca": "CSA",
};

function groupByMonth(events: HistoryListItem[]): HistoryListItem[][] {
  return Array.from({ length: 12 }, (_, index) =>
    events.filter(({ date }) => Number(date.slice(5, 7)) === index + 1),
  );
}

const OPEN_MONTHS_KEY = "openMonths";

// 重新整理或從別的網站返回時，在瀏覽器還原捲動位置之前先展開，否則會停在頁尾
const RESTORE_SCRIPT = `{const m=history.state?.${OPEN_MONTHS_KEY};if(Array.isArray(m))for(const d of document.querySelectorAll("details[data-month]"))d.open=m.includes(d.dataset.month)}`;

function getMonthElements(): HTMLDetailsElement[] {
  return [...document.querySelectorAll<HTMLDetailsElement>("details[data-month]")];
}

/** 把展開的月份記在這一筆瀏覽紀錄，返回時才還原得了 */
function saveOpenMonths() {
  const months = getMonthElements().filter(({ open }) => open);
  window.history.replaceState(
    { ...window.history.state, [OPEN_MONTHS_KEY]: months.map(({ dataset }) => dataset.month) },
    "",
  );
}

/** 展開某個錨點所在的月份並捲過去；較舊的瀏覽器不會自動展開 */
function revealAnchor(hash: string) {
  const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
  const month = target && target.closest("details");
  if (!month) return;
  const wasOpen = month.open;
  month.open = true;
  if (!wasOpen) target.scrollIntoView();
}

const subscribeNothing = () => () => {};

/** 依月份列出整年的大事，只展開有標示的那個月；月份連結黏在畫面上方，桌面則在左欄 */
export function HistoryYear({
  list,
  date,
  marked,
}: {
  // HistoryListItem[] 的 JSON
  list: string;
  // 所選的日期，換日期時只展開標示的月份
  date: string;
  // 要標示的大事：今天的，或下一則
  marked: { ids: string[]; label: string };
}) {
  const { t } = useTranslation("history");
  const { locale } = useLocale();
  const titleId = useId();
  const months = useMemo(() => groupByMonth(JSON.parse(list)), [list]);
  const { key } = useLocation();
  const markedIds = marked.ids.join();
  // 伺服器輸出的頁面為 false，此時 RESTORE_SCRIPT 已經還原過；從站內其他頁面進來為 true
  const isClientRendered = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const isRestored = useRef(!isClientRendered);
  // 換日期時只展開標示的月份；上一頁回來時還原當時展開的，要在捲動位置還原之前
  useLayoutEffect(() => {
    if (isRestored.current) {
      isRestored.current = false;
      return;
    }
    const saved: unknown = window.history.state?.[OPEN_MONTHS_KEY];
    for (const month of getMonthElements()) {
      month.open = Array.isArray(saved)
        ? saved.includes(month.dataset.month)
        : markedIds.split(",").some((id) => month.querySelector(`[id="${id}"]`));
    }
  }, [date, markedIds]);

  // 換城市或點月份連結會產生新的紀錄，展開的月份沒有變也要存
  useEffect(saveOpenMonths, [key]);

  // 錨點在收合的月份裡時要展開
  useEffect(() => {
    const reveal = () => revealAnchor(window.location.hash);
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);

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
                  // 網址已經是這個月時不會觸發 hashchange
                  onClick={() => revealAnchor(`#month-${index + 1}`)}
                  className="flex h-11 min-w-11 items-center px-3 text-sm whitespace-nowrap text-muted-foreground tabular-nums underline-offset-4 -outline-offset-2 outline-ring hover:text-foreground hover:underline focus-visible:outline-2"
                >
                  {getMonthName(index, "short")}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div className="mt-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 print:mt-4 print:columns-2 print:gap-x-6 print:space-y-4">
        {months.map((events, index) => (
          <details
            key={index}
            data-month={index + 1}
            // 網址帶錨點或從上一頁返回時，hydrate 之前就會先展開
            suppressHydrationWarning
            onToggle={saveOpenMonths}
            open={events.some(({ id }) => marked.ids.includes(id))}
            className="group border-b open:pb-6 last:border-b-0 print:border-b-0 print:[&::details-content]:[content-visibility:visible]"
          >
            <summary
              id={`month-${index + 1}`}
              className="flex min-h-14 cursor-pointer scroll-mt-12 list-none items-center gap-x-3 outline-ring focus-visible:outline-2 lg:scroll-mt-4 print:min-h-0 print:break-after-avoid [&::-webkit-details-marker]:hidden"
            >
              <h3 className="text-xl">{getMonthName(index, "long")}</h3>{" "}
              <span className="text-sm text-muted-foreground tabular-nums">
                {t("list.count", { count: events.length })}
              </span>
              <ChevronDown
                aria-hidden
                className="ml-auto size-5 group-open:rotate-180 print:hidden"
              />
            </summary>
            {/* 連結的樣式寫在這裡而不是每一個連結上，整頁可少幾 KB */}
            <ol className="border-t border-foreground [&_a]:underline [&_a]:decoration-input [&_a]:underline-offset-4 [&_a]:outline-ring [&_a:focus-visible]:outline-2 [&_a:hover]:decoration-current">
              {events.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  label={marked.ids.includes(event.id) ? marked.label : null}
                />
              ))}
            </ol>
          </details>
        ))}
      </div>
      {!isClientRendered && <script dangerouslySetInnerHTML={{ __html: RESTORE_SCRIPT }} />}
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
        "relative grid scroll-mt-12 grid-cols-[4.5rem_1fr] gap-x-3 border-b py-4 sm:grid-cols-[6rem_1fr] lg:scroll-mt-4 print:break-inside-avoid print:py-2",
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
