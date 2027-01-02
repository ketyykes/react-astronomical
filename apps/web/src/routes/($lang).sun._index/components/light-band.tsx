import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { SunDay } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

import { getDayMinute, getLightSegments, PHASE_STYLES } from "../light-phases";

const DAY_MINUTES = 1440;
const TICK_HOURS = [0, 6, 12, 18, 24];

/** 從零時到午夜的時間帶；時刻列在「一天的光線」，因此對螢幕報讀器隱藏。now 為 null 代表看的不是今天 */
export function LightBand({ day, city, now }: { day: SunDay; city: City; now: number | null }) {
  const segments = getLightSegments(day, city.timeZone);
  const toPercent = (minute: number) => `${(minute / DAY_MINUTES) * 100}%`;

  return (
    <div
      aria-hidden
      data-md-skip
      className={cn("text-xs text-muted-foreground", now !== null && "pt-6")}
    >
      <div className="relative h-12 border">
        {/* 每一段都畫到右端，再由後面的蓋住，縮放時才不會露出細縫 */}
        {segments.map(({ phase, start }) => (
          <span
            key={start}
            data-phase={phase}
            style={{ left: toPercent(start) }}
            className={cn("absolute inset-y-0 right-0", PHASE_STYLES[phase])}
          />
        ))}
        {now !== null && <CurrentTime day={day} city={city} now={now} />}
      </div>
      <div className="relative mt-1 h-4 tabular-nums">
        {TICK_HOURS.map((hour) => (
          <span
            key={hour}
            style={{ left: toPercent(hour * 60) }}
            className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
          >
            {String(hour).padStart(2, "0")}:00
          </span>
        ))}
      </div>
    </div>
  );
}

function CurrentTime({ day, city, now }: { day: SunDay; city: City; now: number }) {
  const { t } = useTranslation("sun");
  const { locale } = useLocale();
  const position = getDayMinute(now, day.date, city.timeZone) / DAY_MINUTES;

  return (
    <span
      style={{ left: `${position * 100}%` }}
      className="absolute -top-1.5 -bottom-1.5 w-0.5 -translate-x-1/2 bg-foreground outline outline-background"
    >
      <span
        // 靠近兩端時往內對齊，才不會超出畫面
        className={cn(
          "absolute bottom-full whitespace-nowrap text-foreground",
          getLabelAlignment(position),
        )}
      >
        {t("light.now", { time: formatTime(new Date(now), locale, city.timeZone) })}
      </span>
    </span>
  );
}

function getLabelAlignment(position: number): string {
  if (position < 0.15) return "left-0";
  if (position > 0.85) return "right-0";
  return "left-1/2 -translate-x-1/2";
}
