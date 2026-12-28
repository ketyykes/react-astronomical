import { Button } from "@react-astronomical/ui/components/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Form, useSearchParams } from "react-router";

import type { SelectedNight } from "../use-selected-night";

const BUTTON_CLASS = "h-11 rounded-sm text-base noscript:hidden";

/** 前後一天、日期欄位與回到今晚；沒有 JavaScript 時以表單送出日期 */
export function NightControls({ selection }: { selection: SelectedNight }) {
  const { t } = useTranslation("milky-way");
  const dateId = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  const [searchParams] = useSearchParams();
  // 輸入到一半的日期，直接寫回欄位會打斷輸入；date 是輸入時選的那一晚，之後由別處改變時就不再使用
  const [draft, setDraft] = useState<{ value: string; date: string } | null>(null);
  const { nights, index, night, moveTo } = selection;
  const { date } = night;
  const otherParams = [...searchParams].filter(([name]) => name !== "date");

  function changeDate(value: string) {
    const target = nights.findIndex((item) => item.date === value);
    if (target === -1) {
      setDraft({ value, date });
      return;
    }
    setDraft(null);
    moveTo(target);
  }

  // hydrate 之前日期欄位可能已經改變，讓畫面跟上
  useEffect(() => {
    const { value } = fieldRef.current!;
    if (value !== date) changeDate(value);
    // 只在載入時檢查一次
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Form method="get" preventScrollReset aria-label={t("controls.label")} className="print:hidden">
      {otherParams.map(([name, value]) => (
        <input key={`${name}=${value}`} type="hidden" name={name} value={value} />
      ))}
      <label htmlFor={dateId} className="text-sm text-muted-foreground">
        {t("controls.date")}
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <div className="flex min-w-0 grow basis-60">
          <Button
            variant="outline"
            aria-label={t("controls.previous")}
            disabled={index === 0}
            onClick={() => moveTo(index - 1)}
            className={`${BUTTON_CLASS} w-11 rounded-r-none`}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <input
            ref={fieldRef}
            id={dateId}
            name="date"
            type="date"
            min={nights[0].date}
            max={nights.at(-1)!.date}
            required
            value={draft?.date === date ? draft.value : date}
            onChange={(event) => changeDate(event.currentTarget.value)}
            onBlur={() => setDraft(null)}
            className="-mx-px h-11 min-w-0 flex-1 rounded-none border border-input bg-background px-3 text-base outline-none focus-visible:z-10 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <Button
            variant="outline"
            aria-label={t("controls.next")}
            disabled={index === nights.length - 1}
            onClick={() => moveTo(index + 1)}
            className={`${BUTTON_CLASS} w-11 rounded-l-none`}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <Button
          variant="outline"
          onClick={() => moveTo(0)}
          aria-current={index === 0 ? "date" : undefined}
          className={`${BUTTON_CLASS} px-4 max-[22.4rem]:w-full aria-[current=date]:border-foreground aria-[current=date]:font-bold`}
        >
          {t("controls.tonight")}
        </Button>
        <noscript>
          <button
            type="submit"
            className="h-11 rounded-sm border border-input px-4 outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {t("controls.submit")}
          </button>
        </noscript>
      </div>
    </Form>
  );
}
