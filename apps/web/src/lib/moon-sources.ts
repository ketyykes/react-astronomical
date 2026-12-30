import type { Locale } from "@/i18n/config";

/** 月相頁與年份頁共用的資料來源；香港天文台的對照表有英文頁 */
export const getMoonSources = (locale: Locale) => ({
  engine: "https://github.com/cosinekitty/astronomy",
  almanac:
    "https://tam.gov.taipei/News_Content.aspx?n=89DC897EDC5F95FF&sms=B7D30D34581B9714&s=459FA45D3346BEE4",
  hko: `https://www.hko.gov.hk/${locale === "en" ? "en" : "tc"}/gts/time/conversion1_text.htm`,
});
