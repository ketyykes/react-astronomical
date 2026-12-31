/** 最後一次查證行星研究現況的日期，例如有沒有大氣；真的重新查證過才能改 */
export const RESEARCH_DATE = "2026-12-31";

/** 有代表性的行星，依頁面上的順序；說明在語系檔 exoplanets 的 notable.planets */
export const NOTABLE_IDS = [
  "proxima-cen-b",
  "51-peg-b",
  "psr-b1257-12-c",
  "trappist-1-e",
  "kepler-186-f",
  "k2-18-b",
  "55-cnc-e",
  "hd-189733-b",
  "kepler-16-b",
  "lhs-1140-b",
  "toi-700-e",
  "wasp-12-b",
] as const;

export type NotableId = (typeof NOTABLE_IDS)[number];
