import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import type { SunCrossings, SunDay } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

import { getDayMinute, getLightSegments, type LightPhase, PHASE_STYLES } from "../light-phases";
import { formatMoment } from "../sun-format";

const MINUTE = 60_000;
const DAY_MINUTES = 1440;
const TICK_HOURS = [0, 6, 12, 18, 24];

type Moment = keyof SunCrossings;

// 依發生的順序；phase 是從那一刻開始的光線
const MORNING: { key: Moment; phase: LightPhase }[] = [
  { key: "astronomical", phase: "astronomical" },
  { key: "nautical", phase: "nautical" },
  { key: "civil", phase: "blue" },
  { key: "blue", phase: "golden" },
  { key: "horizon", phase: "golden" },
  { key: "golden", phase: "day" },
];
const EVENING: { key: Moment; phase: LightPhase }[] = [
  { key: "golden", phase: "golden" },
  { key: "horizon", phase: "golden" },
  { key: "blue", phase: "blue" },
  { key: "civil", phase: "nautical" },
  { key: "nautical", phase: "astronomical" },
  { key: "astronomical", phase: "night" },
];

/** 一天裡光線改變的時刻。now 為 null 代表看的不是今天 */
export function DayLight({ day, city, now }: { day: SunDay; city: City; now: Date | null }) {
  const { t } = useTranslation(["sun", "cities", "common"]);

  return (
    <ContentSection
      title={t("light.title")}
      note={t("light.note", { city: t(`cities:${city.id}`) })}
    >
      <LightBand day={day} city={city} now={now} />
      <div className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2">
        <MomentList part="morning" moments={MORNING} day={day} city={city} />
        <MomentList part="evening" moments={EVENING} day={day} city={city} />
      </div>
    </ContentSection>
  );
}

function MomentList({
  part,
  moments,
  day,
  city,
}: {
  part: "morning" | "evening";
  moments: { key: Moment; phase: LightPhase }[];
  day: SunDay;
  city: City;
}) {
  const { t } = useTranslation(["sun", "cities", "common"]);
  const { locale } = useLocale();
  const context = { t, locale, timeZone: city.timeZone };

  return (
    <div>
      <h3 className="border-b border-foreground pb-2 text-lg font-bold">{t(`light.${part}`)}</h3>
      <ol data-testid={`light-${part}`}>
        {moments.map(({ key, phase }) => {
          const time = day[part][key];
          // 高緯度的夏天沒有全黑，只在傍晚說明一次
          if (time === null && (part === "morning" || key !== "astronomical")) return null;
          return (
            <li
              key={key}
              className="grid grid-cols-[0.75rem_1fr] gap-x-3 border-b py-3 tabular-nums"
            >
              <span aria-hidden className={cn("mt-1 mb-1 border", PHASE_STYLES[phase])} />
              {time === null ? (
                <p>{t("light.never")}</p>
              ) : (
                <div>
                  <p className={cn(key === "horizon" && "font-bold")}>
                    <time dateTime={new Date(time).toISOString()}>
                      {formatMoment(time, day.date, context)}
                    </time>{" "}
                    <span className="ml-1">{t(`light.moments.${part}.${key}.name`)}</span>
                  </p>{" "}
                  <p className="mt-0.5 text-sm leading-relaxed text-pretty text-muted-foreground">
                    {t(`light.moments.${part}.${key}.text`)}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** 從零時到午夜的時間帶；時刻列在下方的清單，因此對螢幕報讀器隱藏 */
function LightBand({ day, city, now }: { day: SunDay; city: City; now: Date | null }) {
  const segments = getLightSegments(day, city.timeZone);
  const toPercent = (minute: number) => `${(minute / DAY_MINUTES) * 100}%`;

  return (
    <div aria-hidden data-md-skip className={cn("text-xs text-muted-foreground", now && "pt-6")}>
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
        {now && <CurrentTime day={day} city={city} now={now} />}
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

function CurrentTime({ day, city, now }: { day: SunDay; city: City; now: Date }) {
  const { t } = useTranslation("sun");
  const { locale } = useLocale();
  const elapsedMs = useElapsedMs(now, MINUTE);
  const current = now.getTime() + elapsedMs;
  const minute = getDayMinute(current, day.date, city.timeZone);
  // 開著頁面過了午夜
  if (minute > DAY_MINUTES) return null;
  const position = minute / DAY_MINUTES;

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
        {t("light.now", { time: formatTime(new Date(current), locale, city.timeZone) })}
      </span>
    </span>
  );
}

function getLabelAlignment(position: number): string {
  if (position < 0.15) return "left-0";
  if (position > 0.85) return "right-0";
  return "left-1/2 -translate-x-1/2";
}
