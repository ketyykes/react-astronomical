import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";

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
  const elapsedSeconds = useElapsedMs(now) / 1000;

  return (
    <>
      <span className="sr-only">{spoken}</span>
      <span aria-hidden="true" className="tabular-nums">
        {formatNumber(km + rateKmS * elapsedSeconds, locale)}
      </span>
    </>
  );
}
