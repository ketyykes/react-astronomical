import { getLocalDate } from "@/lib/format-time";
import { getLaunchTimePrecision } from "@/lib/launch-time";
import type { Launch } from "@/lib/launches.server";

/** 群組的排序鍵：月份為 YYYY-MM，季與年接在所屬期間最後一個月之後 */
function getGroupKey({ net, precision }: Launch, timeZone: string): string {
  const year = net.getUTCFullYear();

  switch (getLaunchTimePrecision(precision)) {
    case "exact":
    case "hour":
      return getLocalDate(net, timeZone).slice(0, 7);
    // 時間未定者的日期以世界時為準，換算時區會退到前一天
    case "date":
    case "month":
      return net.toISOString().slice(0, 7);
    case "quarter": {
      const lastMonth = Math.floor(net.getUTCMonth() / 3) * 3 + 3;
      return `${year}-${String(lastMonth).padStart(2, "0")}-quarter`;
    }
    case "year":
      return `${year}-12-year`;
  }
}

/** 依城市當地的月份分組，只確定到季或年的項目各自成組；群組依時間排序，組內維持原本的順序 */
export function groupLaunches(launches: Launch[], timeZone: string): Launch[][] {
  const groups = new Map<string, Launch[]>();
  for (const launch of launches) {
    const key = getGroupKey(launch, timeZone);
    groups.set(key, [...(groups.get(key) ?? []), launch]);
  }
  return [...groups].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, group]) => group);
}
