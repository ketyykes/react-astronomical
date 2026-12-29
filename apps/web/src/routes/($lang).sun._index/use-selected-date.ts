import { useState } from "react";
import { useSearchParams } from "react-router";

import { useSearchWriter } from "@/hooks/use-search-writer";
import { isSelectableDate } from "@/lib/calendar-date";

/** 選擇的日期以網址的 date 為準，沒有或無效時是今天；選擇後先反映在畫面，停手後才寫回網址 */
export function useSelectedDate(today: string) {
  const [searchParams] = useSearchParams();
  const param = searchParams.get("date");
  const urlDate = param !== null && isSelectableDate(param) ? param : null;
  // null 是今天：換城市後，今天可能是不同的日期
  const [selected, setSelected] = useState(urlDate);
  const [lastUrlDate, setLastUrlDate] = useState(urlDate);
  const hasUrlDateChanged = urlDate !== lastUrlDate;
  if (hasUrlDateChanged) {
    setLastUrlDate(urlDate);
  }

  function setDate(date: string) {
    setSelected(date === today ? null : date);
  }

  function getSearch(): string {
    const next = new URLSearchParams(searchParams);
    if (selected === null) {
      next.delete("date");
    } else {
      next.set("date", selected);
    }
    return next.toString();
  }

  // 剛選好日期就換城市時，網址的日期還沒更新也沒有改變，要保留剛選的
  useSearchWriter(selected === urlDate ? null : getSearch(), () => {
    if (hasUrlDateChanged) setSelected(urlDate);
  });

  return [selected ?? today, setDate] as const;
}
