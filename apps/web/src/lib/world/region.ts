import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import grid from "@/lib/world/region-grid.json";

const CELL_DEGREES = 2;

// 由北到南、由西到東，每格 2 度的地區代碼
const CELLS = grid.rows.map((row) =>
  row.split(" ").flatMap((run) => {
    const [index, length = "1"] = run.split("*");
    return Array<string>(Number(length)).fill(grid.codes[Number(index)]);
  }),
);

/** 經緯度所在地區的代碼：陸地為 ISO 3166-1 兩碼，海洋為 south-china-sea 這類名稱；精度約 200 公里 */
export function getRegionCode(latitude: number, longitude: number): string {
  const row = Math.min(Math.floor((90 - latitude) / CELL_DEGREES), CELLS.length - 1);
  const cells = CELLS[row];
  // 東經 180 度與西經 180 度相同
  return cells[Math.floor((longitude + 180) / CELL_DEGREES) % cells.length];
}

/** 地區名稱；語系檔沒有列出的國家使用瀏覽器或 Node.js 內建的名稱 */
export function getRegionName(t: TFunction<"regions">, code: string, locale: Locale): string {
  // 多數國家沒有翻譯鍵，轉型後以空字串判斷
  const name = t(code as "TW", { defaultValue: "" });
  if (name) {
    return name;
  }
  return new Intl.DisplayNames(locale, { type: "region" }).of(code) ?? code;
}
