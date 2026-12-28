import { useState } from "react";
import { useSearchParams } from "react-router";

import { useSearchWriter } from "@/hooks/use-search-writer";
import type { MilkyWayNight } from "@/lib/astronomy/milky-way";

/** 選擇的夜晚以網址的 date 為準，沒有或不在這 12 個月內時是今晚；選擇後先反映在畫面，停手後才寫回網址 */
export function useSelectedNight(nights: MilkyWayNight[]) {
  const [searchParams] = useSearchParams();
  const findIndex = (date: string | null) =>
    Math.max(
      nights.findIndex((night) => night.date === date),
      0,
    );
  const urlIndex = findIndex(searchParams.get("date"));
  // 記日期而不是第幾晚：換城市後，今晚可能是不同的日期
  const [date, setDate] = useState(nights[urlIndex].date);
  const index = findIndex(date);

  function moveTo(target: number) {
    setDate(nights[Math.min(Math.max(target, 0), nights.length - 1)].date);
  }

  /** 前後一個月的同一天；那個月沒有這一天時是月底 */
  function moveMonth(step: 1 | -1) {
    const [year, month, day] = nights[index].date.split("-").map(Number);
    const lastDay = new Date(Date.UTC(year, month + step, 0)).getUTCDate();
    const target = Date.UTC(year, month - 1 + step, Math.min(day, lastDay));
    moveTo(index + Math.round((target - Date.parse(nights[index].date)) / 86_400_000));
  }

  function getSearch(): string {
    const next = new URLSearchParams(searchParams);
    if (index === 0) {
      next.delete("date");
    } else {
      next.set("date", nights[index].date);
    }
    return next.toString();
  }

  useSearchWriter(index === urlIndex ? null : getSearch(), () => moveTo(urlIndex));

  return { nights, index, night: nights[index], moveTo, moveMonth };
}

export type SelectedNight = ReturnType<typeof useSelectedNight>;
