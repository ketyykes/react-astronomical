import type { SkyFrame } from "@/lib/astronomy/sky-frame";
import { getSkyLight, type SkyLight } from "@/lib/astronomy/sky-view";

const STEP = 5 * 60_000;

// 由白天到全黑愈來愈暗，和首頁的時間帶使用相同的顏色
const COLORS: Record<SkyLight, string> = {
  day: "var(--day)",
  bright: "color-mix(in oklab, var(--dusk) 30%, var(--day))",
  dusk: "color-mix(in oklab, var(--dusk) 60%, var(--day))",
  dark: "color-mix(in oklab, var(--dusk) 90%, var(--day))",
  night: "var(--night)",
};

/** 滑桿下方的時間帶，畫出這一天什麼時候夠暗；只是輔助，天色另有文字 */
export function LightBand({ frame }: { frame: SkyFrame }) {
  const { start, end } = frame;
  const segments: { from: number; light: SkyLight }[] = [];
  for (let time = start; time < end; time += STEP) {
    const light = getSkyLight(frame, time);
    if (light !== segments.at(-1)?.light) segments.push({ from: time, light });
  }

  return (
    <div
      aria-hidden
      className="flex h-3 border border-foreground [--day:var(--sky)] [--dusk:var(--primary)] [--night:var(--foreground)] dark:[--day:var(--constellation)] dark:[--dusk:var(--sky)] dark:[--night:var(--sky)]"
    >
      {segments.map(({ from, light }, index) => (
        <div
          key={from}
          style={{
            flexGrow: (segments[index + 1]?.from ?? end) - from,
            backgroundColor: COLORS[light],
          }}
        />
      ))}
    </div>
  );
}
