import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@react-astronomical/ui/components/input";
import { Label } from "@react-astronomical/ui/components/label";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import z from "zod";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";
import {
  fromKilograms,
  getWeight,
  toKilograms,
  type WeightUnit,
  WORLDS,
  type WorldId,
} from "@/lib/physics/gravity";

const EXAMPLE_KG = 60;
const MAX_KG = 500;
const UNITS: WeightUnit[] = ["kg", "lb"];
const OTHER_WORLDS = WORLDS.filter(({ id }) => id !== "earth");
const MAX_RATIO = Math.max(...OTHER_WORLDS.map(({ ratio }) => ratio));
// 停止輸入這麼久之後才播報結果，避免每按一個鍵就報一次
const ANNOUNCE_DELAY = 1000;

/** 中文輸入法可能打出全形數字 */
function parseWeight(value: string, unit: WeightUnit): number {
  return toKilograms(Number(value.normalize("NFKC")), unit);
}

function isValidWeight(value: string, unit: WeightUnit): boolean {
  const kilograms = parseWeight(value, unit);
  return kilograms > 0 && kilograms <= MAX_KG;
}

/** 填入欄位的數值，最多一位小數 */
function toFieldValue(kilograms: number, unit: WeightUnit): string {
  return String(Math.round(fromKilograms(kilograms, unit) * 10) / 10);
}

/** 各星球上體重計的讀數；體重只留在元件裡，不送出、不儲存，也不寫入網址 */
export function WeightCalculator() {
  const { t } = useTranslation("gravity");
  const { locale } = useLocale();
  const id = useId();
  const [unit, setUnit] = useState<WeightUnit>("kg");
  // 上一次有效的體重；保留換算前的精確值，來回切換單位才不會失真
  const [kilograms, setKilograms] = useState(EXAMPLE_KG);
  // hydrate 之前輸入的內容不會被計算，因此先停用欄位
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasChanged, setHasChanged] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const max = formatNumber(Math.floor(fromKilograms(MAX_KG, unit)), locale);
  const {
    register,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(
      z.object({
        weight: z
          .string()
          .refine((value) => isValidWeight(value, unit), t("weights.error", { max })),
      }),
    ),
    // 輸入到一半不顯示錯誤，離開欄位後才檢查
    mode: "onTouched",
    defaultValues: { weight: String(EXAMPLE_KG) },
  });
  const error = errors.weight?.message;

  useEffect(() => setIsHydrated(true), []);

  function changeWeight(value: string) {
    setHasChanged(true);
    if (isValidWeight(value, unit)) {
      setKilograms(parseWeight(value, unit));
    }
  }

  function changeUnit(next: WeightUnit) {
    setHasChanged(true);
    setUnit(next);
    setValue("weight", toFieldValue(kilograms, next));
    clearErrors("weight");
  }

  function getWeightText(ratio: number): string {
    const weight = getWeight(fromKilograms(kilograms, unit), ratio);
    return t("weights.value", {
      value: formatNumber(weight, locale, 1),
      unit: t(`weights.units.${unit}`),
    });
  }

  function getSummary(): string {
    // 剛開啟頁面時不播報
    if (!hasChanged) {
      return "";
    }
    if (error) {
      return error;
    }
    const getText = (world: WorldId) =>
      getWeightText(WORLDS.find((item) => item.id === world)!.ratio);
    return t("weights.announcement", {
      moon: getText("moon"),
      mars: getText("mars"),
      jupiter: getText("jupiter"),
    });
  }
  const summary = getSummary();

  useEffect(() => {
    const timer = setTimeout(() => setAnnouncement(summary), ANNOUNCE_DELAY);
    return () => clearTimeout(timer);
  }, [summary]);

  return (
    <ContentSection title={t("weights.title")} note={t("weights.note")}>
      <noscript>
        <p className="leading-relaxed">{t("weights.noscript")}</p>
      </noscript>
      <form noValidate onSubmit={(event) => event.preventDefault()} className="noscript:hidden">
        <fieldset disabled={!isHydrated} className="space-y-2">
          <Label htmlFor={`${id}-weight`} className="text-sm">
            {t("weights.label")}
          </Label>
          <div className="flex gap-2">
            <Input
              id={`${id}-weight`}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error` : undefined}
              className="h-11 max-w-48 text-base tabular-nums md:text-base"
              {...register("weight", { onChange: (event) => changeWeight(event.target.value) })}
            />
            <div role="group" aria-label={t("weights.unit")} className="flex shrink-0">
              {UNITS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={unit === item}
                  onClick={() => changeUnit(item)}
                  className="h-11 cursor-pointer border border-input px-4 outline-ring not-first:-ml-px hover:bg-secondary focus-visible:z-10 focus-visible:outline-2 aria-pressed:z-10 aria-pressed:border-foreground aria-pressed:font-bold"
                >
                  {t(`weights.units.${item}`)}
                </button>
              ))}
            </div>
          </div>
          {error && (
            <p id={`${id}-error`} className="text-destructive">
              {error}
            </p>
          )}
        </fieldset>
      </form>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <p className="mt-6">{t("weights.basis", { weight: getWeightText(1) })}</p>
      <dl className="mt-3 border-t border-foreground">
        {OTHER_WORLDS.map(({ id: world, ratio }) => (
          <div
            key={world}
            className="relative grid grid-cols-[1fr_auto] items-center gap-x-4 border-b py-3"
          >
            <dt className="text-lg font-bold">{t(`worlds.${world}`)}</dt>
            <dd className="row-span-2 text-2xl tabular-nums sm:text-3xl">
              {getWeightText(ratio)}
            </dd>{" "}
            <dd className="text-sm text-muted-foreground tabular-nums">
              {t("weights.ratio", { ratio })}
              {/* 以木星為全長，同一比例畫出差距 */}
              <span
                aria-hidden
                className="absolute -bottom-0.5 left-0 h-[3px] bg-planet"
                style={{ width: `${(ratio / MAX_RATIO) * 100}%` }}
              />
            </dd>
          </div>
        ))}
      </dl>
    </ContentSection>
  );
}
