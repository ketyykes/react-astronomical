import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Form, useSearchParams, useSubmit } from "react-router";

import { CITIES, type CityId } from "@/lib/cities";

/**
 * 觀測城市選單：GET 表單把選擇寫進網址並保留其他查詢參數，沒有 JavaScript 時用按鈕送出。
 * resetParam 是只對目前城市有意義的查詢參數，換城市時清除
 */
export function CityPicker({ cityId, resetParam }: { cityId: CityId; resetParam?: string }) {
  const { t } = useTranslation(["common", "cities"]);
  const submit = useSubmit();
  const [searchParams] = useSearchParams();
  const otherParams = [...searchParams].filter(([name]) => name !== "city" && name !== resetParam);
  const selectRef = useRef<HTMLSelectElement>(null);

  // 上一頁、下一頁時讓選單跟著網址；不用 key 重新掛載，避免鍵盤焦點遺失
  useEffect(() => {
    if (selectRef.current) {
      selectRef.current.value = cityId;
    }
  }, [cityId]);

  function changeCity(value: string) {
    // 其他控制項剛改變網址、畫面還沒跟上時，表單裡的隱藏欄位是舊的，因此以目前的網址為準
    const params = new URLSearchParams(window.location.search);
    if (resetParam) params.delete(resetParam);
    params.set("city", value);
    // 指定目前的頁面，網址的 # 才不會留下來，換城市後又捲到那裡
    void submit(params, { action: window.location.pathname, preventScrollReset: true });
  }

  return (
    <Form method="get" className="flex flex-wrap items-center gap-3">
      {otherParams.map(([name, value]) => (
        <input key={`${name}=${value}`} type="hidden" name={name} value={value} />
      ))}
      <label htmlFor="city" className="text-muted-foreground">
        {t("cityPicker.label")}
      </label>
      <div className="relative">
        <select
          ref={selectRef}
          id="city"
          name="city"
          defaultValue={cityId}
          onChange={(event) => changeCity(event.currentTarget.value)}
          className="h-11 min-w-40 appearance-none rounded-sm border border-input bg-background pr-10 pl-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {CITIES.map(({ id }) => (
            <option key={id} value={id} className="bg-background text-foreground">
              {t(`cities:${id}`)}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
      <noscript>
        <button
          type="submit"
          className="h-11 rounded-sm border border-input px-4 outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {t("cityPicker.submit")}
        </button>
      </noscript>
    </Form>
  );
}
