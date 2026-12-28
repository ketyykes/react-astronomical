import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import { type BirthdayError, getBirthdayRange } from "@/lib/astronomy/birthday";
import { CITIES, type City, resolveCity } from "@/lib/cities";
import { formatFullDate } from "@/lib/format-time";

import { birthdaySchema } from "../birthday-schema";

const FIELD_CLASS =
  "h-11 w-full min-w-0 rounded-sm border border-input bg-background px-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:border-destructive";

/**
 * 生日與出生城市；送出後寫進網址。沒有 JavaScript 時由瀏覽器原生送出，loader 以相同規則驗證。
 * date、city 與 error 來自目前網址，resultTitle 為目前結果的標題
 */
export function BirthdayForm({
  date,
  city,
  now,
  error,
  resultTitle,
}: {
  date: string;
  city: City;
  now: Date;
  error: BirthdayError | null;
  resultTitle: string | null;
}) {
  const { t } = useTranslation(["birthday", "cities"]);
  const { locale } = useLocale();
  const navigate = useNavigate();
  const id = useId();
  // 日期欄位放不進不存在的日期，留空讓人重填
  const isDateUsable = error !== "malformed" && error !== "nonexistent";
  const initialDate = isDateUsable ? date : "";
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, dirtyFields },
  } = useForm({
    resolver: zodResolver(birthdaySchema),
    // 上一頁、下一頁時欄位跟著網址
    values: { date: initialDate, city: city.id as string },
    // 保留 hydrate 之前已經填好的內容
    resetOptions: { keepDirtyValues: true },
    // 逐位輸入年份時不要一直改變錯誤訊息；也不可在失焦時驗證，
    // 否則按下送出的瞬間訊息消失、按鈕上移，這次點擊就沒有作用
    reValidateMode: "onSubmit",
  });
  const range = getBirthdayRange(resolveCity(useWatch({ control, name: "city" })), now);
  const [submittedQuery, setSubmittedQuery] = useState<string>();

  const getQuery = (values: { date: string; city: string }) => `?${new URLSearchParams(values)}`;
  // 網址裡的日期有問題時，改過欄位就不再顯示
  const urlError = dirtyFields.date ? undefined : error;
  const errorKey = (errors.date?.message as BirthdayError | undefined) ?? urlError;
  const formatDay = (day: string) => formatFullDate(new Date(day), locale, "UTC");

  return (
    <form
      method="get"
      noValidate
      onSubmit={handleSubmit((values) => {
        // 送出後不再算是改過，之後按上一頁才會換成網址裡的值
        reset(values, { keepDirtyValues: false });
        const query = getQuery(values);
        setSubmittedQuery(query);
        return navigate(query, { replace: query === getQuery({ date, city: city.id }) });
      })}
      className={cn(resultTitle && "border-t pt-6")}
    >
      {resultTitle && <h2 className="mb-4 font-bold">{t("form.another")}</h2>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <label htmlFor={`${id}-date`} className="block text-sm text-muted-foreground">
            {t("form.date")}
          </label>
          <input
            id={`${id}-date`}
            type="date"
            autoComplete="bday"
            min={range.first}
            max={range.last}
            defaultValue={initialDate}
            aria-invalid={!!errorKey}
            aria-describedby={errorKey ? `${id}-error` : undefined}
            className={cn(FIELD_CLASS, "tabular-nums dark:scheme-dark")}
            {...register("date")}
          />
        </div>
        {/* 單欄時緊接在日期之後，兩欄時移到下方一整列 */}
        {errorKey && (
          <p
            id={`${id}-error`}
            className="text-pretty text-destructive sm:order-last sm:col-span-2"
          >
            {t(`form.errors.${errorKey}`, {
              first: formatDay(range.first),
              last: formatDay(range.last),
            })}
          </p>
        )}
        <div className="min-w-0 space-y-2">
          <label htmlFor={`${id}-city`} className="block text-sm text-muted-foreground">
            {t("form.city")}
          </label>
          <div className="relative">
            <select
              id={`${id}-city`}
              defaultValue={city.id}
              className={cn(FIELD_CLASS, "appearance-none pr-10")}
              {...register("city")}
            >
              {CITIES.map((item) => (
                <option key={item.id} value={item.id} className="bg-background text-foreground">
                  {t(`cities:${item.id}`)}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
          </div>
        </div>
      </div>
      <Button type="submit" className="mt-4 h-11 w-full rounded-sm px-6 text-base sm:w-auto">
        {t("form.submit")}
      </Button>
      {/* 前端換頁時報讀器不會讀出新內容，因此送出後讀出結果的標題 */}
      <p role="status" className="sr-only">
        {submittedQuery === getQuery({ date, city: city.id }) && resultTitle}
      </p>
    </form>
  );
}
