import type { Locale } from "@/i18n/config";
import resources from "@/locales";

/** 尺寸與格式由 scripts/generate-share-images.ts 決定 */
export const SHARE_IMAGE = { width: 1200, height: 630, type: "image/jpeg" };

/**
 * 頁面的分享圖路徑與替代文字；path 不含語系前綴。
 * 依路徑的第一段選圖，日月食與流星雨的專頁沿用列表頁的圖，沒有對應的圖時使用首頁的
 */
export function getShareImage(path: string, locale: Locale) {
  const texts = resources[locale].share;
  const [, segment] = path.split("/");
  const name = segment in texts ? (segment as keyof typeof texts) : "home";
  const { title, tagline } = texts[name];

  return { path: `/og/${name}.${locale}.jpg`, title, tagline, alt: `${title} | ${tagline}` };
}
