import type { Locale } from "@/i18n/config";
import type resources from "@/locales";

/**
 * 可被搜尋引擎收錄的公開頁面，sitemap 與 llms.txt 由此產生。
 * path 不含語系前綴；namespace 是語系檔的名稱，該檔案需有 meta.title 與 meta.description。
 */
export const PUBLIC_PAGES = [
  { path: "/", namespace: "home" },
  { path: "/eclipses", namespace: "eclipses" },
] as const satisfies readonly {
  path: string;
  namespace: keyof (typeof resources)[Locale];
}[];
