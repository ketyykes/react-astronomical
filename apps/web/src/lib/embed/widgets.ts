import { localizePath, type Locale } from "@/i18n/config";
import type { CityId } from "@/lib/cities";

export const WIDGET_IDS = ["moon", "events"] as const;
export type WidgetId = (typeof WIDGET_IDS)[number];

export const WIDGET_THEMES = ["auto", "light", "dark"] as const;
export type WidgetTheme = (typeof WIDGET_THEMES)[number];

// 沒有指令碼就無法依內容調整高度，因此固定為 200 像素寬、文字放大 1.15 倍也放得下的高度
const HEIGHTS: Record<WidgetId, number> = { moon: 260, events: 360 };
const MAX_WIDTH = 600;

// 無法辨識時使用第一種
export function resolveWidget(id: string | null): WidgetId {
  return WIDGET_IDS.find((widget) => widget === id) ?? WIDGET_IDS[0];
}

export function resolveWidgetTheme(value: string | null): WidgetTheme {
  return WIDGET_THEMES.find((theme) => theme === value) ?? WIDGET_THEMES[0];
}

/** 網站主貼上的 iframe 程式碼；title 不可含有 HTML 的特殊字元 */
export function getEmbedCode({
  origin,
  locale,
  widget,
  cityId,
  theme,
  title,
}: {
  origin: string;
  locale: Locale;
  widget: WidgetId;
  cityId: CityId;
  theme: WidgetTheme;
  title: string;
}): string {
  const path = localizePath(`/embed/${widget}`, locale);

  return `<iframe
  src="${origin}${path}?city=${cityId}&amp;theme=${theme}"
  title="${title}"
  loading="lazy"
  width="100%"
  height="${HEIGHTS[widget]}"
  style="border:0;max-width:${MAX_WIDTH}px"
></iframe>`;
}
