import { useEffect, useState } from "react";
import { useNavigation, useSearchParams } from "react-router";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { isMotionReduced } from "@/hooks/use-effects";
import { useSearchWriter } from "@/hooks/use-search-writer";
import {
  type LocalMoment,
  parseMoment,
  SKY_TIME_STEP,
  toInstant,
  toLocalMoment,
} from "@/lib/astronomy/sky-time";
import { FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";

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
  const requested = searchParams.has("time") ? parseMoment(searchParams) : null;
  // 沒有寫時刻時，由伺服器決定
  const urlTime = requested ? toInstant(requested, city.timeZone) : page.time;

  const { state, location: destination } = useNavigation();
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
  const isLoaded = target >= frame.start && target < frame.end;
  const time = isLoaded ? target : frame.start + ((((target - frame.start) % DAY) + DAY) % DAY);

  // 終點的正午屬於下一天，因此停在前一格；頭尾兩天只到能查的日期為止
  const first = Math.max(
    frame.start,
    toInstant({ date: FIRST_DATE, time: "00:00" }, city.timeZone),
  );
  const last =
    Math.min(frame.end, toInstant({ date: LAST_DATE, time: "23:59" }, city.timeZone) + MINUTE) -
    SKY_TIME_STEP;

  const [isStarted, setIsStarted] = useState(false);
  const [isReduced, setIsReduced] = useState(false);
  const [waited, setWaited] = useState(0);
  // 換頁途中先暫停
  const isPlaying = isStarted && isLoaded && state === "idle";

  // 播放時每一格都重畫，較慢的裝置會讓換頁遲遲完成不了，因此點連結、換城市或上一頁時就停
  useEffect(() => {
    if (!isStarted) return;
    const stop = (event: Event) => {
      const isLink = event.target instanceof Element && event.target.closest("a") !== null;
      if (event.type !== "click" || isLink) setIsStarted(false);
    };
    const controller = new AbortController();
    for (const type of ["click", "change", "popstate"]) {
      window.addEventListener(type, stop, { capture: true, signal: controller.signal });
    }
    return () => controller.abort();
  }, [isStarted]);

  /** 以畫面上的時刻移動；新的一天還沒載入時，日期仍是剛選的那一天 */
  function shift(next: number, isPlayback = false) {
    setSelected({
      time: target + Math.min(Math.max(next, first), last) - time,
      timeZone: city.timeZone,
      pendingSearch: isPlayback ? undefined : getPendingSearch(),
    });
  }

  function getPendingSearch(): string | undefined {
    return destination && new URLSearchParams(destination.search).toString();
  }

  function moveTo(next: number) {
    setIsStarted(false);
    shift(Math.round(next / MINUTE) * MINUTE);
  }

  function setMoment(next: LocalMoment) {
    setIsStarted(false);
    setSelected({
      time: toInstant(next, city.timeZone),
      timeZone: city.timeZone,
      pendingSearch: getPendingSearch(),
    });
  }

  /** 改以網址為準；按「現在」時網址可能不會改變，要自己清除 */
  function reset() {
    setIsStarted(false);
    setSelected(null);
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
    if (hasChanged && searchParams.toString() !== selected?.pendingSearch) reset();
  });

  function play(elapsed: number) {
    if (time + elapsed >= last) {
      moveTo(last);
      return;
    }
    shift(time + elapsed, true);
  }

  useAnimationFrame(isPlaying, (elapsed) => {
    if (!isReduced) {
      play((elapsed / 1000) * PLAY_RATE);
      return;
    }
    const total = waited + elapsed;
    setWaited(total % REDUCED_INTERVAL);
    if (total >= REDUCED_INTERVAL) play(REDUCED_STEP);
  });

  function togglePlay() {
    if (isStarted) {
      moveTo(time);
      return;
    }
    // 已經在終點時從頭開始
    if (time >= last) shift(first);
    setIsReduced(isMotionReduced());
    setWaited(0);
    setIsStarted(true);
  }

  return {
    time,
    last,
    moment,
    // 停手後、網址也更新了；這時才通知螢幕報讀器
    isSettled: !isChanged,
    isPlaying: isStarted,
    setMoment,
    moveTo,
    reset,
    togglePlay,
  };
}

export type SkyTime = ReturnType<typeof useSkyTime>;
