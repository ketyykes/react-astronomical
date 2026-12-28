import { useEffect, useState } from "react";
import { useNavigation, useSearchParams } from "react-router";

import { useAnimationFrame } from "@/hooks/use-animation-frame";

import { FIRST_DATE, isSelectable, LAST_DATE, toDate, toDay } from "./solar-system-date";

// 滑桿從中心往前後各延伸的天數
const RANGE_DAYS = 365;
const DAYS_PER_MS = 10 / 1000;
// 偏好減少動態時，每隔這麼久才前進一天
const REDUCED_INTERVAL = 500;
// 停手這麼久之後才更新網址
const WRITE_DELAY = 300;

const FIRST_DAY = toDay(FIRST_DATE);
const LAST_DAY = toDay(LAST_DATE);

function clampDay(day: number): number {
  return Math.min(Math.max(day, FIRST_DAY), LAST_DAY);
}

/** 滑桿以今天為中心；選的日期不在今天前後一年內時，改以那一天為中心 */
function getCenter(day: number, today: number): number {
  return Math.abs(day - today) <= RANGE_DAYS ? today : day;
}

/** 選擇的日期以網址的 date 為準，沒有或無效時是今天；滑桿與播放先反映在畫面，停手後才寫回網址 */
export function useSelectedDay(todayDate: string) {
  const [searchParams, setSearchParams] = useSearchParams();
  const isNavigating = useNavigation().state !== "idle";
  const search = searchParams.toString();
  const today = toDay(todayDate);
  const urlDate = searchParams.get("date");
  const urlDay = urlDate && isSelectable(urlDate) ? toDay(urlDate) : today;

  // 播放時可以有小數
  const [position, setPosition] = useState(urlDay);
  const [center, setCenter] = useState(() => getCenter(urlDay, today));
  const [isStarted, setIsStarted] = useState(false);
  const [isReduced, setIsReduced] = useState(false);
  const [waited, setWaited] = useState(0);
  const [lastSearch, setLastSearch] = useState(search);
  const [writtenSearch, setWrittenSearch] = useState<string | null>(null);

  const day = Math.floor(position);
  const first = clampDay(center - RANGE_DAYS);
  const last = clampDay(center + RANGE_DAYS);
  const isPlaying = isStarted && position < last;

  function moveTo(target: number) {
    const next = clampDay(Math.floor(target));
    setIsStarted(false);
    setPosition(next);
    if (next < first || next > last) {
      setCenter(getCenter(next, today));
    }
  }

  // 點連結或上一頁使網址改變時以網址為準；自己寫入的不算，否則會蓋掉還在拖曳的值
  if (search !== lastSearch) {
    setLastSearch(search);
    setWrittenSearch(null);
    if (search !== writtenSearch) {
      moveTo(urlDay);
    }
  }

  useAnimationFrame(isPlaying, (elapsed) => {
    if (!isReduced) {
      setPosition((value) => Math.min(last, value + elapsed * DAYS_PER_MS));
      return;
    }
    const total = waited + elapsed;
    setWaited(total % REDUCED_INTERVAL);
    if (total >= REDUCED_INTERVAL) {
      setPosition(Math.min(last, day + 1));
    }
  });

  function togglePlay() {
    if (isPlaying) {
      moveTo(position);
      return;
    }
    // 已經在終點時從頭開始
    if (position >= last) {
      setPosition(first);
    }
    setIsReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setWaited(0);
    setIsStarted(true);
  }

  useEffect(() => {
    // 換頁途中寫入網址會取消換頁；如果換頁後仍在這一頁，會重新計時
    if (isPlaying || day === urlDay || isNavigating) {
      return;
    }
    const timer = setTimeout(() => {
      // 剛點了連結、畫面還沒跟上時，不可用舊的日期蓋掉新網址
      if (new URLSearchParams(window.location.search).toString() !== search) {
        return;
      }
      const next = new URLSearchParams(search);
      if (day === today) {
        next.delete("date");
      } else {
        next.set("date", toDate(day));
      }
      setWrittenSearch(next.toString());
      setSearchParams(next, { replace: true, preventScrollReset: true });
    }, WRITE_DELAY);
    return () => clearTimeout(timer);
  }, [day, today, urlDay, isPlaying, search, isNavigating, setSearchParams]);

  return { today, urlDay, day, position, first, last, isPlaying, moveTo, togglePlay };
}

export type SelectedDay = ReturnType<typeof useSelectedDay>;
