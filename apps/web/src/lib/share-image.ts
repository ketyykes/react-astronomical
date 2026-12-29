import type { Locale } from "@/i18n/config";
import resources from "@/locales";
import "@/locales/texts/share";

/** 產生腳本 scripts/generate-share-images.ts 依此尺寸截圖；改格式時要同步修改腳本的截圖設定 */
export const SHARE_IMAGE = { width: 1200, height: 630, type: "image/jpeg" };

/**
 * 頁面的分享圖路徑與替代文字；path 不含語系前綴。
 * 依路徑的前兩段（例如 sun-taiwan）或第一段選圖，日月食與流星雨等專頁沿用列表頁的圖，沒有對應的圖時使用首頁的
 */
export function getShareImage(path: string, locale: Locale) {
  const texts = resources[locale].share;
  const [, first, second] = path.split("/");
  const isName = (key: string): key is keyof typeof texts => key in texts;
  const name = [`${first}-${second}`, first].find(isName) ?? "home";
  const { title, tagline } = texts[name];

  const separator = locale === "zh-TW" ? "：" : ": ";
  return {
    path: `/og/${name}.${locale}.jpg`,
    title,
    tagline,
    alt: `${title}${separator}${tagline}`,
  };
}
