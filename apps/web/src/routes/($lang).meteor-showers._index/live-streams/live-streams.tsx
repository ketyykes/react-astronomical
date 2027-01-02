import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useElementSize } from "@/hooks/use-element-size";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { City } from "@/lib/cities";
import { projectToScreen } from "@/lib/webgl/space-painter";

import { StreamControls } from "./stream-controls";
import { getCamera, getEarth, getLabelPoint, type Vector } from "./stream-scene";
import { getNearest, type StreamPeak } from "./stream-times";
import { useLiveStreams } from "./use-live-streams";

export interface LiveStreamsProps {
  controlsRef: RefObject<HTMLElement | null>;
  peaks: StreamPeak[];
  city: City;
}

/** 蓋在靜態圖上的塵埃帶；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveStreams({ controlsRef, peaks, city }: LiveStreamsProps) {
  const { t } = useTranslation("meteors");
  const stageRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(stageRef);
  const live = useLiveStreams(stageRef, peaks);
  const handlers = useTurnDrag(live.turnBy);
  const { mode, time, turn } = live;

  /** 控制項在畫面下方，舞台完全捲出去時先捲回來 */
  function showStage() {
    if (stageRef.current!.getBoundingClientRect().bottom > 0) return;
    stageRef.current!.scrollIntoView({ block: "nearest" });
  }

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive && (
        <>
          {mode === "far" && getLabels()}
          <div
            {...handlers}
            role="application"
            aria-label={t("streams.label")}
            tabIndex={0}
            className="absolute inset-x-0.5 inset-y-[10%] cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <StreamControls
              peaks={peaks}
              city={city}
              time={time}
              mode={mode}
              isPlaying={live.isPlaying}
              onPlay={() => {
                showStage();
                live.togglePlay();
              }}
              onTime={live.moveTo}
              onMode={(next) => {
                showStage();
                live.changeMode(next);
              }}
              onPeak={(peak) => {
                showStage();
                live.goTo(peak);
              }}
            />,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );

  /** 太陽、地球與最近的塵埃帶；名稱放在光點下方，疊到前面的就不寫 */
  function getLabels() {
    const aspect = width / height;
    const camera = getCamera(time, turn, aspect);
    const { stream } = getNearest(peaks, time);
    const earth = getEarth(time).at;
    const labels: { name: string; at: Vector }[] = [
      { name: t("streams.earth"), at: earth },
      { name: t(`streams.parents.${stream}`), at: getLabelPoint(stream, camera, earth, aspect) },
      { name: t("streams.sun"), at: [0, 0, 0] },
    ];
    const placed: { x: number; y: number; width: number }[] = [];
    return labels.map(({ name, at }) => {
      const spot = projectToScreen(at, camera, aspect);
      if (!spot || Math.abs(spot.x) > 0.9 || Math.abs(spot.y) > 0.85) return null;
      const x = (0.5 + spot.x / 2) * width;
      const y = (0.5 - spot.y / 2) * height + 22;
      // 中文一個字約 15 像素，英文約 8 像素
      const nameWidth = [...name].reduce((sum, letter) => sum + (letter > "~" ? 15 : 8), 16);
      const isCovered = placed.some(
        (other) =>
          Math.abs(other.x - x) < (other.width + nameWidth) / 2 && Math.abs(other.y - y) < 26,
      );
      if (isCovered) return null;
      placed.push({ x, y, width: nameWidth });
      return (
        <span
          key={name}
          style={{ left: x, top: y }}
          className="absolute -translate-1/2 bg-background/70 px-1.5 text-sm font-medium whitespace-nowrap"
        >
          {name}
        </span>
      );
    });
  }
}
