import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Form, useSearchParams } from "react-router";

import { addDays, isSelectableDate } from "@/lib/calendar-date";

const BUTTON_CLASS = "h-11 rounded-sm text-base focus-visible:z-10 noscript:hidden";

interface DateFieldLabels {
  // 整組控制項的名稱
  group: string;
  date: string;
  previous: string;
  next: string;
  // 回到今天或今晚；沒有 current 時不需要
  current?: string;
  submit: string;
}

/** 前後一天、日期欄位與回到今天；沒有 JavaScript 時以表單送出日期。日期以網址參數 date 表示 */
export function DateField({
  date,
  first,
  last,
  current,
  labels,
  resets = [],
  onChange,
  onDraft,
  className,
}: {
  date: string;
  // 可以選的範圍
  first: string;
  last: string;
  // 今天或今晚的日期；沒有時不顯示回到今天的按鈕
  current?: string;
  labels: DateFieldLabels;
  // 沒有 JavaScript 時，換日期要一併拿掉的網址參數
  resets?: string[];
  onChange: (date: string) => void;
  // 輸入到一半、還不是可用的日期時呼叫
  onDraft?: () => void;
  className?: string;
}) {
  const dateId = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  const [searchParams] = useSearchParams();
  // 輸入到一半的日期，直接寫回欄位會打斷輸入；date 是輸入時選的日期，之後由別處改變時就不再使用
  const [draft, setDraft] = useState<{ value: string; date: string } | null>(null);
  const otherParams = [...searchParams].filter(
    ([name]) => name !== "date" && !resets.includes(name),
  );

  function changeDate(value: string) {
    if (!isSelectableDate(value) || value < first || value > last) {
      onDraft?.();
      setDraft({ value, date });
      return;
    }
    setDraft(null);
    onChange(value);
  }

  // hydrate 之前日期欄位可能已經改變，讓畫面跟上
  useEffect(() => {
    const { value } = fieldRef.current!;
    if (value !== date) changeDate(value);
    // 只在載入時檢查一次
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Form
      method="get"
      preventScrollReset
      aria-label={labels.group}
      className={cn("print:hidden", className)}
    >
      {otherParams.map(([name, value]) => (
        <input key={`${name}=${value}`} type="hidden" name={name} value={value} />
      ))}
      <label htmlFor={dateId} className="text-sm text-muted-foreground">
        {labels.date}
      </label>
      {/* 最窄的手機放不下時，「今天」換到下一行，日期才不會被月曆圖示蓋住 */}
      <div className="mt-2 flex flex-wrap gap-2">
        <div className="flex min-w-0 grow basis-60 max-[20rem]:flex-wrap">
          <Button
            variant="outline"
            aria-label={labels.previous}
            disabled={date === first}
            onClick={() => onChange(addDays(date, -1))}
            className={`${BUTTON_CLASS} w-11 rounded-r-none`}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <input
            ref={fieldRef}
            id={dateId}
            name="date"
            type="date"
            min={first}
            max={last}
            required
            value={draft?.date === date ? draft.value : date}
            onChange={(event) => changeDate(event.currentTarget.value)}
            onBlur={() => setDraft(null)}
            className="-mx-px h-11 min-w-0 flex-1 rounded-none max-[20rem]:order-first max-[20rem]:mx-0 max-[20rem]:mb-2 max-[20rem]:basis-full border border-input bg-background px-3 text-base outline-ring focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <Button
            variant="outline"
            aria-label={labels.next}
            disabled={date === last}
            onClick={() => onChange(addDays(date, 1))}
            className={`${BUTTON_CLASS} w-11 rounded-l-none`}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        {current !== undefined && (
          <Button
            variant="outline"
            onClick={() => onChange(current)}
            aria-current={date === current ? "date" : undefined}
            className={`${BUTTON_CLASS} px-4 max-[22.4rem]:w-full aria-[current=date]:border-foreground aria-[current=date]:font-bold`}
          >
            {labels.current}
          </Button>
        )}
        <noscript>
          <button
            type="submit"
            className="h-11 rounded-sm border border-input px-4 outline-ring hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {labels.submit}
          </button>
        </noscript>
      </div>
    </Form>
  );
}
