import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useElementSize } from "@/hooks/use-element-size";
import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import { KM_PER_AU } from "@/lib/astronomy/constants";
import { formatMonth } from "@/lib/format-time";
import { projectToScreen } from "@/lib/webgl/space-painter";
import "@/locales/texts/flight";

import { formatAu, formatDistance, formatLightTime } from "../components/format-probe";
import {
  EVENT_TIMES,
  getCamera,
  getFacts,
  getLabelSpots,
  getLastEvent,
  START_TIME,
} from "./flight-scene";
import { useLiveFlight } from "./use-live-flight";

const DAY = 86_400_000;
// 按鈕只放最值得看的幾個時刻
const STOPS = ["jupiter", "saturn", "portrait", "interstellar", "now"] as const;

export interface LiveFlightProps {
  controlsRef: RefObject<HTMLElement | null>;
  // 畫到什麼時候，也就是開啟頁面的時刻
  end: number;
}

/** 蓋在靜態圖上的飛行畫面；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveFlight({ controlsRef, end }: LiveFlightProps) {
  const { t } = useTranslation("flight");
  const { t: tProbes } = useTranslation("probes");
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(stageRef);
  const live = useLiveFlight(stageRef, end);
  const handlers = useTurnDrag(live.turnBy);
  const { mode, time } = live;

  const month = formatMonth(new Date(time), locale, "UTC");
  const { distance, lightSeconds, speed } = getFacts(time);
  const facts = t("facts", {
    distance: formatDistance(tProbes, distance * KM_PER_AU, locale),
    au: formatAu(tProbes, distance * KM_PER_AU, locale),
    lightTime: formatLightTime(tProbes, lightSeconds),
    speed: speed.toFixed(1),
  });
  const event = t(`events.${getLastEvent(time)}`);

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive && (
        <>
          {getLabels()}
          <div
            {...handlers}
            role="application"
            aria-label={t("label")}
            tabIndex={0}
            className="absolute inset-x-0.5 inset-y-[10%] cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <div className="tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p className="text-3xl font-bold max-[20rem]:text-2xl">{month}</p>
                <div className="flex gap-2 max-sm:w-full max-[20rem]:flex-wrap">
                  {(["beside", "far"] as const).map((view) => (
                    <Button
                      key={view}
                      variant="outline"
                      onClick={() => live.changeMode(view)}
                      aria-pressed={mode === view}
                      className="h-11 rounded-sm px-4 text-base max-sm:flex-1 aria-pressed:border-foreground aria-pressed:font-bold"
                    >
                      {t(`views.${view}`)}
                    </Button>
                  ))}
                </div>
              </div>
              {/* 依最長的內容預留行數，播放時下方才不會跳動 */}
              <p className="mt-3 min-h-[2lh] lg:min-h-[1lh] max-[22rem]:min-h-[3lh] max-[16rem]:min-h-[4lh] max-[28rem]:[&:lang(en)]:min-h-[3lh] max-[22rem]:[&:lang(en)]:min-h-[4lh] max-[16rem]:[&:lang(en)]:min-h-[6lh]">
                {facts}
              </p>
              <p className="min-h-[1lh] max-[35rem]:min-h-[2lh] max-[17rem]:min-h-[3lh] max-[42rem]:[&:lang(en)]:min-h-[2lh] max-[22rem]:[&:lang(en)]:min-h-[3lh] max-[17rem]:[&:lang(en)]:min-h-[4lh]">
                {event}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2 max-[19rem]:grid-cols-2 sm:flex">
                <Button
                  variant="outline"
                  onClick={live.togglePlay}
                  className="h-11 gap-2 rounded-sm text-base max-sm:px-0 sm:min-w-28 sm:px-4"
                >
                  {live.isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
                  {t(live.isPlaying ? "pause" : "play")}
                </Button>
                {STOPS.map((stop) => (
                  <Button
                    key={stop}
                    variant="outline"
                    onClick={() => jumpToStop(stop)}
                    className="h-11 rounded-sm text-base max-sm:px-0 sm:px-4"
                  >
                    {t(`stops.${stop}`)}
                  </Button>
                ))}
              </div>
              <div className="mt-2">
                <RangeSlider
                  min={0}
                  max={Math.floor((end - START_TIME) / DAY)}
                  value={Math.round((time - START_TIME) / DAY)}
                  onChange={({ currentTarget }) =>
                    live.moveTo(START_TIME + currentTarget.valueAsNumber * DAY)
                  }
                  autoComplete="off"
                  aria-label={t("slider")}
                  aria-valuetext={`${month} ${facts}`}
                />
              </div>
            </div>,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );

  /** 飛過行星與越過日球層頂要從遠處看；淡藍小點是在它旁邊回頭看 */
  function jumpToStop(stop: (typeof STOPS)[number]) {
    live.jumpTo(stop === "now" ? end : EVENT_TIMES[stop]);
    if (stop !== "now") live.changeMode(stop === "portrait" ? "beside" : "far");
  }

  /** 名稱放在光點下方；會疊到前面已經放好的名稱時改放上方，再不行就不寫 */
  function getLabels() {
    const aspect = width / height;
    const camera = getCamera(mode, time, live.turn, aspect);
    const placed: { x: number; y: number; width: number }[] = [];
    return getLabelSpots(mode, time).map(({ kind, id, at }) => {
      const spot = projectToScreen(at, camera, aspect);
      if (!spot || Math.abs(spot.x) > 0.9 || Math.abs(spot.y) > 0.88) return null;
      const name = kind === "probe" ? tProbes(`probes.${id}`) : t(`names.${id}`);
      const x = (0.5 + spot.x / 2) * width;
      const y = (0.5 - spot.y / 2) * height;
      const nameWidth = name.length * (locale === "en" ? 9 : 15) + 12;
      // 名稱的中心在光點下方或上方多遠
      const offset = [18, -18].find((gap) =>
        placed.every(
          (other) =>
            Math.abs(other.x - x) >= (other.width + nameWidth) / 2 ||
            Math.abs(other.y - y - gap) >= 24,
        ),
      );
      if (offset === undefined) return null;
      placed.push({ x, y: y + offset, width: nameWidth });
      return (
        <span
          key={id}
          style={{ left: x, top: y + offset }}
          className="absolute -translate-1/2 bg-background/70 px-1.5 text-sm font-medium whitespace-nowrap"
        >
          {name}
        </span>
      );
    });
  }
}
