import { useEffect, useState } from "react";

import { useLocale } from "@/hooks/use-locale";

import { formatNumber } from "./format-probe";

/**
 * 每秒更新的公里數，由載入時的距離加上變化率推算。
 * 變動的數字不給螢幕報讀器，改讀 spoken 這段固定的文字。
 */
export function LiveDistance({
  km,
  rateKmS,
  now,
  spoken,
}: {
  km: number;
  rateKmS: number;
  now: Date;
  spoken: string;
}) {
  const { locale } = useLocale();
  // 首次渲染與伺服器一致；不使用裝置時鐘的時刻，避免時鐘不準時數字跳動
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const update = () => setElapsedSeconds((performance.now() - start) / 1000);
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [now]);

  return (
    <>
      <span className="sr-only">{spoken}</span>
      <span aria-hidden="true" className="tabular-nums">
        {formatNumber(km + rateKmS * elapsedSeconds, locale)}
      </span>
    </>
  );
}
