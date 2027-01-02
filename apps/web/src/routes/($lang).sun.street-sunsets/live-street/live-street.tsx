import { type RefObject, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";
import type { StreetId, StreetSunset } from "@/lib/astronomy/street-sunsets";

import { StreetControls } from "./street-controls";
import type { StreetRenderer } from "./street-renderer";
import {
  END,
  getStreet,
  getStreetDays,
  OPENING,
  START,
  type StreetDay,
  type StreetDayKind,
} from "./street-scene";
import { useStreetTexts } from "./use-street-texts";

const MINUTE = 60_000;
// 播放時每秒幾分鐘
const RATE = 2;

export interface LiveStreetProps {
  // 每條街道的下一次懸日，由早到晚
  events: StreetSunset[];
  controlsRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態圖上的傍晚街道；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveStreet({ events, controlsRef }: LiveStreetProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [streetId, setStreetId] = useState(events[0].street);
  const [kind, setKind] = useState<StreetDayKind>("second");
  const [days, setDays] = useState<StreetDay[]>(() => getStreetDays(events[0]));
  const texts = useStreetTexts();
  const playback = usePlayback({
    start: START,
    end: END,
    opening: OPENING,
    openingEnd: 0,
    getRate: () => RATE,
  });
  const street = getStreet(streetId);
  const day = days.find((item) => item.kind === kind)!;

  const live = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createStreetRenderer } = await import("./street-renderer");
      return createStreetRenderer(canvas, isForced);
    },
    isBusy: () => playback.isMoving,
    draw(renderer: StreetRenderer, clock, elapsed) {
      if (playback.isMoving && isInView()) playback.advance(elapsed);
      renderer.draw({
        street,
        // 每條街道的建築物不同，但每次看都一樣
        seed: street.latitude * 1000,
        time: day.time + playback.value * MINUTE,
        clock,
      });
    },
  });

  /** 等捲到一半才開始播放，才看得到太陽落到街道中間；捲過頭也停下 */
  function isInView() {
    const { top, bottom, height } = stageRef.current!.getBoundingClientRect();
    return bottom > 0 && top + height / 2 < window.innerHeight;
  }

  /** 控制項在畫面下方，舞台完全捲出去時先捲回來 */
  function showStage() {
    if (stageRef.current!.getBoundingClientRect().bottom > 0) return;
    stageRef.current!.scrollIntoView({ block: "nearest" });
  }

  function chooseStreet(id: StreetId) {
    showStage();
    setStreetId(id);
    setKind("second");
    setDays(getStreetDays(events.find((event) => event.street === id)!));
    playback.moveTo(OPENING);
    playback.jumpTo(0);
  }

  const minutes = Math.round(playback.value);
  const time = day.time + minutes * MINUTE;

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive &&
        createPortal(
          <StreetControls
            time={texts.getTimeText(day.date, time)}
            state={texts.getStateText(time, street)}
            minutes={minutes}
            isPlaying={playback.isPlaying}
            days={days.map((item) => ({ kind: item.kind, label: texts.getDayLabel(item) }))}
            kind={kind}
            streets={events.map((event) => event.street)}
            street={streetId}
            onPlay={() => {
              showStage();
              playback.togglePlay();
            }}
            onMinutes={playback.moveTo}
            onDay={(next) => {
              showStage();
              setKind(next);
              playback.moveTo(0);
            }}
            onStreet={chooseStreet}
          />,
          controlsRef.current!,
        )}
    </>
  );
}
