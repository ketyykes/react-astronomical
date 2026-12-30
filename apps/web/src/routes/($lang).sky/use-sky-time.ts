import { useState } from "react";
import { useSearchParams } from "react-router";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useSearchWriter } from "@/hooks/use-search-writer";
import { parseMoment, toInstant, toLocalMoment } from "@/lib/astronomy/sky-time";

import type { SkyPage } from "./sky-page.server";

const MINUTE = 60_000;
// 播放時每秒走多久
const PLAY_RATE = 45 * MINUTE;
// 偏好減少動態時，每隔這麼久才前進半小時
const REDUCED_INTERVAL = 1000;
const REDUCED_STEP = 30 * MINUTE;

/** 選擇的時刻（毫秒）；拖曳與播放先反映在畫面，停手後才寫回網址 */
export function useSkyTime(page: SkyPage) {
  const { frame, city } = page;
  const [searchParams] = useSearchParams();
  const requested = parseMoment(searchParams);
  const urlTime = requested ? toInstant(requested, city.timeZone) : page.time;

  // 換了日期或城市就有新的內容，以它的時刻為準
  const [selected, setSelected] = useState({ page, time: page.time });
  const time = selected.page === page ? selected.time : page.time;
  const [isStarted, setIsStarted] = useState(false);
  const [isReduced, setIsReduced] = useState(false);
  const [waited, setWaited] = useState(0);
  const isPlaying = isStarted && time < frame.end;

  function setTime(target: number) {
    const clamped = Math.min(Math.max(target, frame.start), frame.end);
    setSelected({ page, time: clamped });
  }

  function moveTo(target: number) {
    setIsStarted(false);
    setTime(Math.round(target / MINUTE) * MINUTE);
  }

  function getSearch(): string {
    const next = new URLSearchParams(searchParams);
    const moment = toLocalMoment(time, city.timeZone);
    next.set("date", moment.date);
    next.set("time", moment.time);
    return next.toString();
  }

  // 沒有指定時刻、也還沒拖曳時，網址維持原樣
  const isChanged = Math.abs(time - urlTime) >= MINUTE;
  useSearchWriter(isPlaying || !isChanged ? null : getSearch(), () => {
    if (urlTime >= frame.start && urlTime <= frame.end) moveTo(urlTime);
  });

  useAnimationFrame(isPlaying, (elapsed) => {
    if (!isReduced) {
      setTime(time + (elapsed / 1000) * PLAY_RATE);
      return;
    }
    const total = waited + elapsed;
    setWaited(total % REDUCED_INTERVAL);
    if (total >= REDUCED_INTERVAL) setTime(time + REDUCED_STEP);
  });

  function togglePlay() {
    if (isPlaying) {
      moveTo(time);
      return;
    }
    // 已經在終點時從頭開始
    if (time >= frame.end) setTime(frame.start);
    setIsReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setWaited(0);
    setIsStarted(true);
  }

  return { time, isPlaying, isSelected: isChanged || requested !== null, moveTo, togglePlay };
}

export type SkyTime = ReturnType<typeof useSkyTime>;
