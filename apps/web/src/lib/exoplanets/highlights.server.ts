import type { Exoplanet } from "./exoplanets";
import data from "./highlights.json";

/** 各清單列出的行星與總數；由 scripts/generate-exoplanets.ts 產生 */
interface ExoplanetHighlights {
  // 資料取得的日期（UTC）
  date: string;
  total: number;
  // 大小與星光都有資料、畫在圖上的數量，以及其中大小是推估的數量
  charted: number;
  estimated: number;
  // 清單內容是行星的代碼
  nearest: string[];
  similar: string[];
  planets: Exoplanet[];
}

export const EXOPLANET_HIGHLIGHTS = data as ExoplanetHighlights;
