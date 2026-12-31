import { ChevronDown } from "lucide-react";
import { type ReactNode, useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Form, useNavigation, useSearchParams, useSubmit } from "react-router";

/**
 * 下拉選單：GET 表單把選擇寫進網址的 name 參數並保留其他查詢參數，沒有 JavaScript 時用按鈕送出。
 * resetParam 是只對目前的選擇有意義的查詢參數，換選項時清除。children 是 option 或 optgroup
 */
export function QuerySelect({
  name,
  value,
  label,
  resetParam,
  onChoose,
  children,
}: {
  name: string;
  value: string;
  label: string;
  resetParam?: string;
  onChoose?: (value: string) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation("common");
  const submit = useSubmit();
  const isNavigating = useNavigation().state !== "idle";
  const [searchParams] = useSearchParams();
  const otherParams = [...searchParams].filter(([key]) => key !== name && key !== resetParam);
  const selectRef = useRef<HTMLSelectElement>(null);

  function change(selected: string) {
    onChoose?.(selected);
    // 其他控制項剛改變網址、畫面還沒跟上時，表單裡的隱藏欄位是舊的，因此以目前的網址為準
    const params = new URLSearchParams(window.location.search);
    if (resetParam) params.delete(resetParam);
    params.set(name, selected);
    // 指定目前的頁面，網址的 # 才不會留下來，換選項後又捲到那裡
    void submit(params, { action: window.location.pathname, preventScrollReset: true });
  }

  const chooseEarly = useEffectEvent(() => {
    const selected = selectRef.current?.value;
    if (selected && selected !== value) change(selected);
  });

  // 程式碼載入完之前選的沒有人處理，這時補上；要在下面的 effect 之前，否則會先被還原
  useEffect(() => chooseEarly(), []);

  // 上一頁、下一頁，或選擇後的換頁被取消時，讓選單跟著網址；不用 key 重新掛載，避免鍵盤焦點遺失
  const isMounted = useRef(false);
  useEffect(() => {
    if (isMounted.current && selectRef.current && !isNavigating) {
      selectRef.current.value = value;
    }
    isMounted.current = true;
  }, [value, isNavigating]);

  return (
    <Form method="get" className="flex flex-wrap items-center gap-3">
      {otherParams.map(([key, other]) => (
        <input key={`${key}=${other}`} type="hidden" name={key} value={other} />
      ))}
      <label htmlFor={name} className="text-muted-foreground">
        {label}
      </label>
      <div className="relative max-w-full min-w-[min(10rem,100%)]">
        <select
          ref={selectRef}
          id={name}
          name={name}
          defaultValue={value}
          onChange={(event) => change(event.currentTarget.value)}
          className="h-11 w-full appearance-none rounded-sm border border-input bg-background pr-10 pl-3 text-base text-foreground outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 [&_:is(option,optgroup)]:bg-background [&_:is(option,optgroup)]:text-foreground"
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
      <noscript>
        <button
          type="submit"
          className="h-11 rounded-sm border border-input px-4 outline-ring hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("cityPicker.submit")}
        </button>
      </noscript>
    </Form>
  );
}
