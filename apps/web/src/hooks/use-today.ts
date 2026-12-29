import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { getLocalDate } from "@/lib/format-time";

const MINUTE = 60_000;

/** 當地的今天（YYYY-MM-DD）；now 是伺服器產生資料的時刻，開著頁面過了午夜也會跟著換 */
export function useToday(now: Date, timeZone: string): string {
  const elapsedMs = useElapsedMs(now, MINUTE);
  return getLocalDate(new Date(now.getTime() + elapsedMs), timeZone);
}
