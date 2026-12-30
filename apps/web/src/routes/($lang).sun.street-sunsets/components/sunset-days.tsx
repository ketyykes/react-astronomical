import { useLocale } from "@/hooks/use-locale";
import type { StreetSunset } from "@/lib/astronomy/street-sunsets";
import { formatDate, formatTime } from "@/lib/format-time";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";

/** 一次懸日的三天，各自的日期與時刻 */
export function SunsetDays({ days }: { days: StreetSunset["days"] }) {
  const { locale } = useLocale();

  return (
    <ul className="grid grid-cols-3 gap-x-3 tabular-nums max-[20rem]:grid-cols-1">
      {days.map(({ date, time }) => (
        <li key={date}>
          <time dateTime={new Date(time).toISOString()} className="block">
            <span className="block text-sm text-muted-foreground">
              {formatDate(new Date(date), locale, "UTC", "short")}
            </span>{" "}
            <span className="block text-xl font-bold">
              {formatTime(new Date(time), locale, TAIWAN_TIME_ZONE)}
            </span>
          </time>
        </li>
      ))}
    </ul>
  );
}
