import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Form, Link, useSearchParams } from "react-router";

import { DateField } from "@/components/date-field";
import type { LocalMoment } from "@/lib/astronomy/sky-time";
import { FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";

const FIELD_CLASS =
  "h-11 border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50";

/** 日期、時刻與回到現在；沒有 JavaScript 時以表單送出 */
export function MomentForm({
  moment,
  onChange,
  onReset,
}: {
  moment: LocalMoment;
  onChange: (moment: LocalMoment) => void;
  // 回到現在
  onReset: () => void;
}) {
  const { t } = useTranslation("sky-chart");
  const timeId = useId();
  const [searchParams] = useSearchParams();
  const otherParams = [...searchParams].filter(([name]) => name !== "date" && name !== "time");

  return (
    <div className="space-y-4 print:hidden">
      <DateField
        date={moment.date}
        first={FIRST_DATE}
        last={LAST_DATE}
        labels={{
          group: t("controls.label"),
          date: t("controls.date"),
          previous: t("controls.previous"),
          next: t("controls.next"),
          submit: t("controls.submit"),
        }}
        onChange={(date) => onChange({ ...moment, date })}
      />
      <Form method="get" preventScrollReset aria-label={t("controls.timeLabel")}>
        {otherParams.map(([name, value]) => (
          <input key={`${name}=${value}`} type="hidden" name={name} value={value} />
        ))}
        <input type="hidden" name="date" value={moment.date} />
        <label htmlFor={timeId} className="text-sm text-muted-foreground">
          {t("controls.time")}
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            id={timeId}
            name="time"
            type="time"
            required
            value={moment.time}
            onChange={({ currentTarget: { value } }) => {
              if (value) onChange({ ...moment, time: value });
            }}
            className={`${FIELD_CLASS} tabular-nums`}
          />
          <noscript>
            <button type="submit" className={FIELD_CLASS}>
              {t("controls.submit")}
            </button>
          </noscript>
          <Link
            to={{ search: new URLSearchParams(otherParams).toString() }}
            preventScrollReset
            // 在新分頁或新視窗開啟時，這一頁的時刻不變
            onClick={(event) => {
              if (!event.ctrlKey && !event.metaKey && !event.shiftKey) onReset();
            }}
            className="flex h-11 items-center border border-input px-4 outline-ring hover:bg-muted focus-visible:outline-2"
          >
            {t("controls.now")}
          </Link>
        </div>
      </Form>
    </div>
  );
}
