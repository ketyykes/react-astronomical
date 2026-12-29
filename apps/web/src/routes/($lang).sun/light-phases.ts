import type { SunDay } from "@/lib/astronomy/sun-times";
import { getWallClock } from "@/lib/format-time";

export type LightPhase = "night" | "astronomical" | "nautical" | "blue" | "golden" | "day";

/** 時間帶與清單共用的底色。藍調與黃金時刻靠顏色區分；夜視模式只剩明暗，每一段都由暗到亮 */
export const PHASE_STYLES: Record<LightPhase, string> = {
  night: "bg-[color-mix(in_oklab,var(--constellation)_85%,var(--background))] dark:bg-sky",
  astronomical:
    "bg-[color-mix(in_oklab,var(--constellation)_62%,var(--background))] dark:bg-[color-mix(in_oklab,var(--foreground)_6%,var(--background))]",
  nautical:
    "bg-[color-mix(in_oklab,var(--constellation)_40%,var(--background))] dark:bg-[color-mix(in_oklab,var(--foreground)_13%,var(--background))]",
  blue: "bg-[color-mix(in_oklab,var(--primary)_38%,var(--background))] dark:bg-[color-mix(in_oklab,var(--constellation)_55%,var(--background))]",
  golden:
    "bg-[color-mix(in_oklab,var(--moon)_48%,var(--background))] dark:bg-[color-mix(in_oklab,var(--moon)_45%,var(--background))]",
  day: "bg-background dark:bg-[color-mix(in_oklab,var(--foreground)_52%,var(--background))]",
};

const MINUTE = 60_000;
const DAY_MINUTES = 1440;

export interface LightSegment {
  phase: LightPhase;
  // 從當地零時起算的分鐘
  start: number;
  end: number;
}

/** 某個時刻在當地日期 date 的第幾分鐘；過了午夜會大於 1440 */
export function getDayMinute(time: number, date: string, timeZone: string): number {
  return (getWallClock(time, timeZone) - Date.parse(date)) / MINUTE;
}

/** 一天由零時到午夜的光線；整夜不會全黑時沒有 night */
export function getLightSegments(
  { date, morning, evening }: SunDay,
  timeZone: string,
): LightSegment[] {
  // 沒有發生的時刻，清晨視為零時、傍晚視為午夜
  const toMinute = (time: number | null, fallback: number) =>
    time === null
      ? fallback
      : Math.min(Math.max(getDayMinute(time, date, timeZone), 0), DAY_MINUTES);
  const morningEdges = [
    morning.astronomical,
    morning.nautical,
    morning.civil,
    morning.blue,
    morning.golden,
  ].map((time) => toMinute(time, 0));
  const eveningEdges = [
    evening.golden,
    evening.blue,
    evening.civil,
    evening.nautical,
    evening.astronomical,
  ].map((time) => toMinute(time, DAY_MINUTES));

  const edges = [0, ...morningEdges, ...eveningEdges, DAY_MINUTES];
  const phases: LightPhase[] = [
    "night",
    "astronomical",
    "nautical",
    "blue",
    "golden",
    "day",
    "golden",
    "blue",
    "nautical",
    "astronomical",
    "night",
  ];
  return phases
    .map((phase, index) => ({ phase, start: edges[index], end: edges[index + 1] }))
    .filter(({ start, end }) => end > start);
}
