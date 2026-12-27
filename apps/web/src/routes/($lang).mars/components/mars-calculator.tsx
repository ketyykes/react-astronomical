import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@react-astronomical/ui/components/input";
import { Label } from "@react-astronomical/ui/components/label";
import type { TFunction } from "i18next";
import { type ComponentProps, type ReactNode, useEffect, useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import z from "zod";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { formatFullDate, getLocalDate } from "@/lib/format-time";
import { getMarsAge, getMarsJump, getMarsWeight } from "@/lib/mars-units";

import { formatNumber } from "./format-mars";

const MAX_WEIGHT_KG = 500;
const JUMP_CM = 40;
// 停止輸入這麼久之後才播報結果，避免每按一個鍵就報一次
const ANNOUNCE_DELAY = 1000;

/** 兩個欄位都可以留空；留空不算錯，也不顯示結果 */
function createCalculatorSchema(t: TFunction<"mars">) {
  return z.object({
    weight: z
      .string()
      .refine(
        (value) => value === "" || (Number(value) > 0 && Number(value) <= MAX_WEIGHT_KG),
        t("calculator.weightError", { max: MAX_WEIGHT_KG }),
      ),
    // 以使用者當地的日期判斷是否為未來
    birthday: z.string().refine((value) => {
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      return value <= getLocalDate(new Date(), timeZone);
    }, t("calculator.birthdayError")),
  });
}

/** 火星上的體重計讀數與火星年齡；只在瀏覽器內計算，不送出也不儲存 */
export function MarsCalculator() {
  const { t } = useTranslation("mars");
  const { locale } = useLocale();
  const schema = createCalculatorSchema(t);
  const {
    register,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: { weight: "", birthday: "" },
  });
  const { weight, birthday } = useWatch({ control });
  // hydrate 之前輸入的內容不會被計算，因此先停用欄位
  const [isHydrated, setIsHydrated] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => setIsHydrated(true), []);

  let weightText: string | undefined;
  if (weight && schema.shape.weight.safeParse(weight).success) {
    weightText = t("calculator.weightValue", {
      kg: formatNumber(getMarsWeight(Number(weight)), locale, 1),
    });
  }

  let ageText: string | undefined;
  let birthdayText: string | undefined;
  if (birthday && schema.shape.birthday.safeParse(birthday).success) {
    const { years, nextBirthday } = getMarsAge(new Date(birthday), new Date());
    ageText = t("calculator.ageValue", { years: formatNumber(years, locale, 1) });
    birthdayText = t("calculator.nextBirthday", {
      date: formatFullDate(nextBirthday, locale, "UTC"),
    });
  }

  const summary = [
    errors.weight?.message,
    weightText && `${t("calculator.weight")} ${weightText}`,
    errors.birthday?.message,
    ageText,
    birthdayText,
  ]
    .filter(Boolean)
    .join(t("calculator.separator"));

  useEffect(() => {
    const timer = setTimeout(() => setAnnouncement(summary), ANNOUNCE_DELAY);
    return () => clearTimeout(timer);
  }, [summary]);

  return (
    <ContentSection title={t("calculator.title")} note={t("calculator.privacy")}>
      <noscript>
        <p className="leading-relaxed">{t("calculator.noscript")}</p>
      </noscript>
      <form noValidate onSubmit={(event) => event.preventDefault()} className="noscript:hidden">
        <fieldset disabled={!isHydrated} className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
          <Field
            label={t("calculator.weightLabel")}
            error={errors.weight?.message}
            type="number"
            inputMode="decimal"
            autoComplete="off"
            {...register("weight")}
          >
            {weightText && (
              <>
                <p className="text-sm text-muted-foreground">{t("calculator.weight")}</p>
                <p className="mt-1 text-4xl tabular-nums">{weightText}</p>
              </>
            )}
          </Field>
          <Field
            label={t("calculator.birthdayLabel")}
            error={errors.birthday?.message}
            type="date"
            autoComplete="bday"
            {...register("birthday")}
          >
            {ageText && (
              <>
                <p className="text-sm text-muted-foreground">{t("calculator.age")}</p>
                <p className="mt-1 text-4xl tabular-nums">{ageText}</p>
                <p className="mt-2 tabular-nums">{birthdayText}</p>
              </>
            )}
          </Field>
        </fieldset>
      </form>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="mt-8 max-w-prose space-y-4 leading-relaxed text-pretty">
        <p>{t("calculator.massNote")}</p>
        <p>{t("calculator.jump", { earth: JUMP_CM, mars: Math.floor(getMarsJump(JUMP_CM)) })}</p>
      </div>
    </ContentSection>
  );
}

/** 一個欄位與它下方的錯誤訊息、計算結果 */
function Field({
  label,
  error,
  children,
  ...props
}: { label: string; error?: string; children: ReactNode } & ComponentProps<"input">) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id} className="text-sm">
        {label}
      </Label>
      <Input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className="h-11 text-base tabular-nums md:text-base dark:scheme-dark"
        {...props}
      />
      {error && (
        <p id={errorId} className="text-destructive">
          {error}
        </p>
      )}
      <div className="pt-2">{children}</div>
    </div>
  );
}
