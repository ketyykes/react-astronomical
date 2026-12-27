import { useLocale } from "@/hooks/use-locale";
import { formatDate, formatTime } from "@/lib/format-time";

/** 表格內的時刻，日期以小字附在後面，窄螢幕換到下一行 */
export function LocalTime({ time, timeZone }: { time: Date; timeZone: string }) {
  const { locale } = useLocale();

  return (
    <time dateTime={time.toISOString()}>
      {formatTime(time, locale, timeZone)}{" "}
      <span className="block text-xs font-normal whitespace-nowrap text-muted-foreground sm:inline">
        {formatDate(time, locale, timeZone, "short")}
      </span>
    </time>
  );
}
