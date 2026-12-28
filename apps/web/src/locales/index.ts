// 文字依分類登記，瀏覽器在每一頁只下載該頁用到的分類。新增分類或頁面時：
// 1. 新的分類：建立 zh-TW/<分類>.ts 與 en/<分類>.ts，加進兩邊的 index.ts，再建立 texts/<分類>.ts 登記
// 2. 頁面的 route.tsx 以 import "@/locales/texts/<分類>" 匯入自己與所用元件的每個分類（common 與 share 已由共用的檔案匯入）；
//    漏掉時畫面會出現鍵名，texts.test.ts 會指出是哪個頁面、哪個分類
// 伺服器端的檔案（*.server.ts、API）改用 ./all.server，一次登記全部
import i18next from "i18next";

import { type Locale, SUPPORTED_LOCALES } from "@/i18n/config";

import type zhTW from "./zh-TW";

type Texts = typeof zhTW;

/** 已登記的文字。型別包含全部的分類，但瀏覽器只有目前頁面匯入過的 */
const resources = { "zh-TW": {}, en: {} } as Record<Locale, Texts>;

/** 登記一個分類，兩種語言一起 */
export function registerTexts<N extends keyof Texts>(
  namespace: N,
  texts: Record<Locale, Texts[N]>,
) {
  for (const locale of SUPPORTED_LOCALES) {
    resources[locale][namespace] = texts[locale];
    // 換頁時 i18next 已經以先前的文字初始化，要另外加入
    if (i18next.isInitialized) i18next.addResourceBundle(locale, namespace, texts[locale]);
  }
}

export default resources;
