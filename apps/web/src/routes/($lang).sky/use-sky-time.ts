import { useState } from "react";
import { useNavigation, useSearchParams } from "react-router";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useSearchWriter } from "@/hooks/use-search-writer";
import { type LocalMoment, parseMoment, toInstant, toLocalMoment } from "@/lib/astronomy/sky-time";

import type { SkyPage } from "./sky-page.server";

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
// 播放時每秒走多久
const PLAY_RATE = 45 * MINUTE;
// 偏好減少動態時，每隔這麼久才前進半小時
const REDUCED_INTERVAL = 1000;
const REDUCED_STEP = 30 * MINUTE;

interface Selection {
  // 毫秒
  time: number;
  timeZone: string;
  // 選擇時還沒換完的頁；換完後仍以比較晚的選擇為準
  pendingSearch?: string;
}

/** 選擇的時刻；拖曳、播放與欄位先反映在畫面，停手後才寫回網址。換到另一天時，寫回後才有新的內容 */
export function useSkyTime(page: SkyPage) {
  const { frame, city } = page;
  const [searchParams] = useSearchParams();
  const requested = parseMoment(searchParams);
  const urlTime = requested ? toInstant(requested, city.timeZone) : page.time;

  const { location: destination } = useNavigation();
  const urlMoment = `${searchParams.get("date")} ${searchParams.get("time")}`;
  const [lastUrlMoment, setLastUrlMoment] = useState(urlMoment);
  const hasChanged = urlMoment !== lastUrlMoment;
  if (hasChanged) {
    setLastUrlMoment(urlMoment);
  }

  // 沒有選擇時以網址為準
  const [selected, setSelected] = useState<Selection | null>(null);
  let target = urlTime;
  if (selected?.timeZone === city.timeZone) {
    target = selected.time;
  } else if (selected) {
    // 換了城市，保留當地的日期與時刻
    target = toInstant(toLocalMoment(selected.time, selected.timeZone), city.timeZone);
  }
  // 新的一天還沒載入時，先看目前這一天的同一個時刻
  const time =
    target >= frame.start && target <= frame.end
      ? target
      : frame.start + ((((target - frame.start) % DAY) + DAY) % DAY);
  const [isStarted, setIsStarted] = useState(false);
  const [isReduced, setIsReduced] = useState(false);
  const [waited, setWaited] = useState(0);
  const isPlaying = isStarted && time < frame.end;

  function select(next: number) {
    setSelected({
      time: next,
      timeZone: city.timeZone,
      pendingSearch: destination && new URLSearchParams(destination.search).toString(),
    });
  }

  const setTime = (next: number) => select(Math.min(Math.max(next, frame.start), frame.end));

  function moveTo(next: number) {
    setIsStarted(false);
    setTime(Math.round(next / MINUTE) * MINUTE);
  }

  function setMoment(next: LocalMoment) {
    setIsStarted(false);
    select(toInstant(next, city.timeZone));
  }

  const moment = toLocalMoment(target, city.timeZone);

  function getSearch(): string {
    const next = new URLSearchParams(searchParams);
    next.set("date", moment.date);
    next.set("time", moment.time);
    return next.toString();
  }

  // 沒有指定時刻、也還沒拖曳時，網址維持原樣
  const isChanged = Math.abs(target - urlTime) >= MINUTE;
  // 剛選好時刻就換城市時，網址的時刻還沒更新也沒有改變，要保留剛選的
  useSearchWriter(isPlaying || !isChanged ? null : getSearch(), () => {
    if (hasChanged && searchParams.toString() !== selected?.pendingSearch) {
      setIsStarted(false);
      setSelected(null);
    }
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

  return {
    time,
    moment,
    setMoment,
    isPlaying,

    moveTo,
    togglePlay,
  };
}

export type SkyTime = ReturnType<typeof useSkyTime>;
