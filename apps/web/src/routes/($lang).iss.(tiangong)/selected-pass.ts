import type { IssPass } from "@/lib/astronomy/iss-passes.server";

// 軌道根數更新會讓時刻略為移動，分享的網址仍要對得上同一次過境
const TOLERANCE_MS = 5 * 60_000;

/** 星圖區塊的 id；選取過境的連結指向這裡，選取後才看得到星圖的變化 */
export const CHART_ID = "chart";

/** 網址的 pass 參數：最高點的 UTC 時刻，精確到分，例如 `2026-12-29T09:25Z` */
export function getPassParam({ peak }: IssPass): string {
  return `${peak.time.toISOString().slice(0, 16)}Z`;
}

/** 網址指定的過境在清單中的位置；沒有指定、無效或已經過去時為 0，也就是下一次 */
export function findPassIndex(passes: IssPass[], param: string | null): number {
  const time = Date.parse(param ?? "");
  let index = 0;
  let nearest = TOLERANCE_MS;

  for (const [passIndex, { peak }] of passes.entries()) {
    const distance = Math.abs(peak.time.getTime() - time);
    if (distance <= nearest) {
      index = passIndex;
      nearest = distance;
    }
  }
  return index;
}
