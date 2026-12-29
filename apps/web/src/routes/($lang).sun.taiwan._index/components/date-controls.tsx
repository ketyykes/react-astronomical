import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { DateField } from "@/components/date-field";
import { useDateParam } from "@/hooks/use-date-param";
import { FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";

/** 日期欄位，以及「下一次」與元旦的捷徑；沒有選擇日期時，日出與日落各自用下一次 */
export function DateControls({
  date,
  nextDate,
  newYear,
}: {
  date: string | null;
  nextDate: string;
  newYear: string;
}) {
  const { t } = useTranslation("sun-spots");
  const [selected, setDate, select] = useDateParam(date ?? nextDate);

  return (
    <div className="space-y-3">
      <DateField
        date={selected}
        first={FIRST_DATE}
        last={LAST_DATE}
        labels={{
          group: t("controls.label"),
          date: t("controls.date"),
          previous: t("controls.previous"),
          next: t("controls.next"),
          submit: t("controls.submit"),
        }}
        onChange={setDate}
      />
      <div className="flex flex-wrap gap-2 print:hidden">
        <DateLink date={null} isCurrent={date === null} onClick={() => select(nextDate)}>
          {t("controls.current")}
        </DateLink>
        <DateLink date={newYear} isCurrent={date === newYear} onClick={() => select(newYear)}>
          {t("controls.newYear", { year: newYear.slice(0, 4) })}
        </DateLink>
      </div>
    </div>
  );
}

function DateLink({
  date,
  isCurrent,
  onClick,
  children,
}: {
  date: string | null;
  isCurrent: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const [searchParams] = useSearchParams();
  const params = new URLSearchParams(searchParams);
  if (date === null) params.delete("date");
  else params.set("date", date);

  return (
    <Link
      to={{ search: params.toString() }}
      preventScrollReset
      onClick={onClick}
      aria-current={isCurrent ? "date" : undefined}
      className="flex h-11 items-center border border-input px-4 outline-ring hover:bg-muted focus-visible:outline-2 aria-[current=date]:border-foreground aria-[current=date]:font-bold"
    >
      {children}
    </Link>
  );
}
