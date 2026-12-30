import { useState } from "react";
import { useNavigation, useSearchParams } from "react-router";

import { useSearchWriter } from "@/hooks/use-search-writer";

interface Selection {
  // null 是 defaultDate：換城市後，今晚可能是不同的日期
  value: string | null;
  // 由連結改變網址，不必寫回
  isLink: boolean;
  // 選擇時還沒換完的頁；換完後仍以比較晚的選擇為準
  pendingSearch?: string;
  // 剛點了連結就選的，那時換頁狀態可能還沒更新；連結的網址到了之後仍以這次選擇為準
  followsLink?: boolean;
}

/**
 * 以網址的 date 換日期，內容由伺服器重新產生。date 是目前內容的日期；選了 defaultDate 時網址不留日期，
 * resets 是換日期時一併拿掉的參數。選了之後先回傳新的日期，停手後才寫回網址，
 * 新內容晚到時才不會打斷輸入，連按前後一天也不會漏掉
 */
export function useDateParam(date: string, defaultDate?: string, resets: string[] = []) {
  const [searchParams] = useSearchParams();
  const { location: destination } = useNavigation();
  const [selected, setSelected] = useState<Selection | null>(null);
  const urlParams = ["date", ...resets].map((name) => searchParams.get(name)).join("&");
  const [lastUrlParams, setLastUrlParams] = useState(urlParams);
  const hasChanged = urlParams !== lastUrlParams;
  if (hasChanged) {
    setLastUrlParams(urlParams);
  }

  // 只先換成選到的日期，用在會自己改變網址的連結
  const select = (value: string) => setSelected({ value, isLink: true });

  const setDate = (value: string) =>
    setSelected((previous) => ({
      value: value === defaultDate ? null : value,
      isLink: false,
      pendingSearch: destination && new URLSearchParams(destination.search).toString(),
      // 連結就是目前的日期時網址不會變，不必等
      followsLink: previous?.isLink ? previous.value !== date : previous?.followsLink,
    }));

  function getSearch(): string | null {
    if (selected === null || selected.isLink) return null;
    const next = new URLSearchParams(searchParams);
    if (selected.value === null) next.delete("date");
    else next.set("date", selected.value);
    for (const name of resets) next.delete(name);
    return next.toString();
  }

  // 剛選好日期就換城市時，網址的日期還沒更新也沒有改變，要保留剛選的
  useSearchWriter(getSearch(), () => {
    if (!hasChanged) return;
    if (selected?.followsLink) setSelected({ ...selected, followsLink: false });
    else if (searchParams.toString() !== selected?.pendingSearch) setSelected(null);
  });

  const shown = selected === null ? date : (selected.value ?? defaultDate ?? date);
  return [shown, setDate, select] as const;
}
