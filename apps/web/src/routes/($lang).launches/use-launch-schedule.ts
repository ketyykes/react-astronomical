import { useEffect, useState } from "react";

import type { LaunchSchedule } from "@/lib/launches";
import { createElapsedTimer } from "@/lib/server-clock";

/**
 * 伺服器沒有發射資料時改由瀏覽器取得。
 *
 * 來源依 IP 限制次數，而 Workers 的對外 IP 由許多網站共用，額度常常已經用完。
 */
export function useLaunchSchedule(serverSchedule: LaunchSchedule | null, serverNow: Date) {
  const [browserData, setBrowserData] = useState<{ schedule: LaunchSchedule; now: Date } | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const isMissing = serverSchedule === null;

  useEffect(() => {
    if (!isMissing) {
      return;
    }
    let isCurrent = true;
    // 裝置時鐘可能不準，以伺服器的時刻為準
    const getElapsed = createElapsedTimer(serverNow);
    const getNow = () => new Date(serverNow.getTime() + getElapsed());
    setIsLoading(true);
    setHasFailed(false);
    // 只有這時才需要驗證程式，動態載入
    import("./browser-launches")
      .then(({ loadBrowserSchedule }) => loadBrowserSchedule(getNow()))
      .catch(() => null)
      .then((schedule) => {
        if (isCurrent) {
          // 倒數從取得資料的時刻起算
          setBrowserData(schedule && { schedule, now: getNow() });
          setHasFailed(schedule === null);
          setIsLoading(false);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [isMissing, serverNow]);

  if (isMissing && browserData) {
    return { ...browserData, isLoading: false, isPending: false };
  }
  // 伺服器輸出時還不知道瀏覽器拿不拿得到，也算等待中
  const isPending = isMissing && !hasFailed;
  return { schedule: serverSchedule, now: serverNow, isLoading, isPending };
}
