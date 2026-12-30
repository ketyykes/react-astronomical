import { useState } from "react";
import { useLocation, useSearchParams } from "react-router";

/**
 * 以網址的 date 換日期，內容由伺服器重新產生。date 是目前內容的日期；選了 defaultDate 時網址不留日期，
 * resets 是換日期時一併拿掉的參數。選了之後先回傳新的日期，不等新內容，連按前後一天才不會漏掉
 */
export function useDateParam(date: string, defaultDate?: string, resets: string[] = []) {
  const { key } = useLocation();
  const [, setSearchParams] = useSearchParams();
  // 網址一改變，新內容就到了，之後以 date 為準
  const [selected, setSelected] = useState({ date, key });

  // 只先換成選到的日期，用在會自己改變網址的連結
  const select = (value: string) => setSelected({ date: value, key });

  function setDate(value: string) {
    select(value);
    setSearchParams(
      (params) => {
        if (value === defaultDate) params.delete("date");
        else params.set("date", value);
        for (const name of resets) params.delete(name);
        return params;
      },
      { replace: true, preventScrollReset: true },
    );
  }

  return [selected.key === key ? selected.date : date, setDate, select] as const;
}
