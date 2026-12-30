import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { CityPicker } from "@/components/city-picker";
import type { CityId } from "@/lib/cities";
import { WIDGET_IDS, WIDGET_THEMES, type WidgetId, type WidgetTheme } from "@/lib/embed/widgets";

/** 選擇小工具、城市與亮暗；都寫在網址上，可以分享，沒有 JavaScript 也能用 */
export function WidgetSettings({
  widget,
  theme,
  cityId,
}: {
  widget: WidgetId;
  theme: WidgetTheme;
  cityId: CityId;
}) {
  const { t } = useTranslation("widgets");

  return (
    <div className="space-y-5">
      <OptionLinks
        param="widget"
        label={t("content.label")}
        options={WIDGET_IDS.map((id) => ({ value: id, label: t(`content.${id}`) }))}
        current={widget}
      />
      <CityPicker isRemembered={false} cityId={cityId} />
      <OptionLinks
        param="theme"
        label={t("theme.label")}
        options={WIDGET_THEMES.map((id) => ({ value: id, label: t(`theme.${id}`) }))}
        current={theme}
      />
    </div>
  );
}

function OptionLinks({
  param,
  label,
  options,
  current,
}: {
  param: string;
  label: string;
  options: { value: string; label: string }[];
  current: string;
}) {
  const [searchParams] = useSearchParams();

  function getLink(value: string) {
    const params = new URLSearchParams(searchParams);
    params.set(param, value);
    return { search: params.toString() };
  }

  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {/* 與城市選單的名稱同寬，選項才會對齊 */}
      <span aria-hidden className="text-muted-foreground sm:min-w-16 sm:[&:lang(en)]:min-w-28">
        {label}
      </span>
      <div className="flex max-[22.4rem]:flex-wrap">
        {options.map((option) => (
          <Link
            key={option.value}
            to={getLink(option.value)}
            preventScrollReset
            aria-current={option.value === current ? "true" : undefined}
            className="flex h-11 items-center border border-input px-3 whitespace-nowrap outline-ring not-first:-ml-px hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 aria-current:border-foreground aria-current:bg-foreground aria-current:text-background sm:px-4"
          >
            {option.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
