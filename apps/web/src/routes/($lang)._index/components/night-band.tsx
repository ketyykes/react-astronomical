import { useLocale } from "@/hooks/use-locale";
import type { NightTimes } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

const HOUR = 3_600_000;
// 日落前與日出後各多畫一段白天
const DAYLIGHT_MARGIN = 0.75 * HOUR;
const HOUR_LABEL_INTERVAL = 3;

// 暮光由淺到深的三段顏色，約略對應民用、航海與天文暮光；數字為暮色所占的比例
const TWILIGHT_COLORS = [30, 60, 90].map(
  (shade) => `color-mix(in oklab, var(--dusk) ${shade}%, var(--day))`,
);

interface Segment {
  start: number;
  end: number;
  color: string;
}

function getSegments(sunset: number, sunrise: number, tonight: NightTimes): Segment[] {
  // 整夜沒有全黑時，前後各三分之一夜畫成暮光，中間停在最深的暮光
  const third = (sunrise - sunset) / 3;
  const duskEnd = tonight.duskEnd?.getTime() ?? sunset + third;
  const dawnStart = tonight.dawnStart?.getTime() ?? sunrise - third;
  const isDark = tonight.duskEnd !== null && tonight.dawnStart !== null;

  const duskStep = (duskEnd - sunset) / TWILIGHT_COLORS.length;
  const dawnStep = (sunrise - dawnStart) / TWILIGHT_COLORS.length;
  return [
    ...TWILIGHT_COLORS.map((color, index) => ({
      start: sunset + duskStep * index,
      end: sunset + duskStep * (index + 1),
      color,
    })),
    { start: duskEnd, end: dawnStart, color: isDark ? "var(--night)" : TWILIGHT_COLORS[2] },
    ...TWILIGHT_COLORS.map((color, index) => ({
      start: sunrise - dawnStep * (index + 1),
      end: sunrise - dawnStep * index,
      color,
    })),
  ];
}

// 月亮在地平線上的區間；月落可能早於月出，此時前後各有一段
function getMoonIntervals({ moonrise, moonset }: NightTimes["moon"], start: number, end: number) {
  const rise = moonrise?.getTime();
  const set = moonset?.getTime();
  let intervals: [number, number][] = [];

  if (rise !== undefined && set !== undefined && rise < set) {
    intervals = [[rise, set]];
  } else {
    if (set !== undefined) intervals.push([start, set]);
    if (rise !== undefined) intervals.push([rise, end]);
  }
  return intervals
    .map(([from, to]) => ({ start: Math.max(from, start), end: Math.min(to, end) }))
    .filter((interval) => interval.start < interval.end);
}

/** 從日落前到日出後的橫向時間帶；只是輔助，實際時刻在旁邊的清單 */
export function NightBand({ tonight, city }: { tonight: NightTimes; city: City }) {
  const { locale } = useLocale();
  if (!tonight.sunset || !tonight.sunrise) {
    return null;
  }

  const sunset = tonight.sunset.getTime();
  const sunrise = tonight.sunrise.getTime();
  const start = sunset - DAYLIGHT_MARGIN;
  const end = sunrise + DAYLIGHT_MARGIN;
  const toPercent = (time: number) => `${(((time - start) / (end - start)) * 100).toFixed(2)}%`;
  const toSpan = (span: { start: number; end: number }) => ({
    left: toPercent(span.start),
    right: `calc(100% - ${toPercent(span.end)})`,
  });

  const hourLabels: { time: number; text: string }[] = [];
  // 距離兩端不到半小時的不標示，避免文字超出時間帶
  const lastLabel = end - HOUR / 2;
  for (let time = Math.ceil(start / HOUR + 0.5) * HOUR; time <= lastLabel; time += HOUR) {
    const text = formatTime(new Date(time), locale, city.timeZone);
    if (Number(text.slice(0, 2)) % HOUR_LABEL_INTERVAL === 0) {
      hourLabels.push({ time, text });
    }
  }

  return (
    <div
      aria-hidden="true"
      className="[--day:var(--sky)] [--dusk:var(--primary)] [--night:var(--foreground)] dark:[--day:var(--constellation)] dark:[--dusk:var(--sky)] dark:[--night:var(--sky)]"
    >
      <div className="relative h-10 overflow-hidden border border-foreground bg-(--day)">
        {getSegments(sunset, sunrise, tonight).map((segment) => (
          <div
            key={segment.start}
            className="absolute inset-y-0"
            style={{
              ...toSpan(segment),
              backgroundColor: segment.color,
            }}
          />
        ))}
      </div>
      <div className="relative mt-1 h-1">
        {getMoonIntervals(tonight.moon, start, end).map((interval) => (
          <div
            key={interval.start}
            className="absolute inset-y-0 bg-moon"
            style={toSpan(interval)}
          />
        ))}
      </div>
      <div className="relative mt-1 h-5 text-xs text-muted-foreground tabular-nums">
        {hourLabels.map(({ time, text }) => (
          <span key={time} className="absolute -translate-x-1/2" style={{ left: toPercent(time) }}>
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
