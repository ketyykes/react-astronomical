import type { TFunction } from "i18next";
import type { ReactNode } from "react";

import { DEFAULT_LOCALE, localizePath, type Locale } from "@/i18n/config";
import type { City } from "@/lib/cities";
import type { WidgetTheme } from "@/lib/embed/widgets";

import { getWidgetStyles } from "../styles";

/** 小工具用到的語系檔；沒有指定時是 events */
export const WIDGET_NAMESPACES = [
  "events",
  "meteors",
  "eclipses",
  "sky",
  "widgets",
  "common",
  "cities",
] as const;

/** 小工具共用的資料；不在 React Router 的畫面內，語系與翻譯由 loader 傳入 */
export interface WidgetContext {
  t: TFunction<typeof WIDGET_NAMESPACES>;
  locale: Locale;
  city: City;
}

/** 完整的 HTML 文件，內容之後是連回本站的連結與城市 */
export function WidgetDocument({
  title,
  theme,
  context,
  children,
}: {
  title: string;
  theme: WidgetTheme;
  context: WidgetContext;
  children: ReactNode;
}) {
  const { t, locale, city } = context;

  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <style dangerouslySetInnerHTML={{ __html: getWidgetStyles(theme) }} />
      </head>
      <body>
        <main>{children}</main>
        <footer>
          <SiteLink path="/" context={context}>
            {t("common:site.name")}
            {locale === DEFAULT_LOCALE && ` ${t("common:site.name", { lng: "en" })}`}
          </SiteLink>{" "}
          <span>{t(`cities:${city.id}`)}</span>
        </footer>
      </body>
    </html>
  );
}

/** 連到本站的頁面並帶上城市；iframe 很小，因此開新分頁 */
export function SiteLink({
  path,
  context: { locale, city },
  className,
  children,
}: {
  path: string;
  context: WidgetContext;
  className?: string;
  children: ReactNode;
}) {
  const separator = path.includes("?") ? "&" : "?";
  const href = `${localizePath(path, locale)}${separator}city=${city.id}`;

  return (
    <a href={href} target="_blank" rel="noopener" className={className}>
      {children}
    </a>
  );
}

/** 還有幾天，寫法與首頁相同 */
export function getCountdown(
  { t }: WidgetContext,
  when: "today" | "tonight" | "tomorrow" | number,
): string {
  if (typeof when === "string") {
    return t(`upcoming.${when}`);
  }
  return `${when} ${t("upcoming.days")}`;
}
