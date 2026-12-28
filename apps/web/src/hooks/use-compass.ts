import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import { createHeadingReader, smoothHeading, snapHeading } from "@/lib/heading";

type CompassStatus = "off" | "requesting" | "waiting" | "raised" | "on" | "denied" | "unavailable";

// Android 的絕對方位在 deviceorientationabsolute，iOS 的羅盤附在 deviceorientation
const EVENTS = ["deviceorientationabsolute", "deviceorientation"] as const;
// 開啟後這麼久沒有方位，就視為裝置沒有指南針
const TIMEOUT = 3000;
// 偏好減少動態時，每轉過這個角度才更新一次
const REDUCED_STEP = 15;

// 桌機瀏覽器也有事件介面但沒有資料，因此只在觸控裝置提供；介面只存在於 HTTPS
function hasCompassSupport(): boolean {
  return "DeviceOrientationEvent" in window && window.matchMedia("(pointer: coarse)").matches;
}

const subscribeNothing = () => () => {};

async function requestPermission(): Promise<boolean> {
  const { requestPermission: request } = DeviceOrientationEvent as unknown as {
    requestPermission?: (absolute: boolean) => Promise<PermissionState>;
  };
  // 較舊的 Android 瀏覽器不需要詢問
  if (!request) {
    return true;
  }
  try {
    return (await request.call(DeviceOrientationEvent, true)) === "granted";
  } catch {
    return false;
  }
}

/**
 * 手機面向的方位。開啟後每次方位改變時以整數角度（北起順時針）呼叫 onHeading；
 * direction 只在八方位改變時更新，供畫面文字使用。看不到分頁時暫停監聽。
 */
export function useCompass(onHeading: (heading: number) => void) {
  // 伺服器與首次渲染一律沒有，hydration 後才判斷
  const isSupported = useSyncExternalStore(subscribeNothing, hasCompassSupport, () => false);
  const [status, setStatus] = useState<CompassStatus>("off");
  const [direction, setDirection] = useState<number | null>(null);
  const isListening = status === "waiting" || status === "raised" || status === "on";
  const handleHeading = useEffectEvent(onHeading);

  useEffect(() => {
    if (!isListening) {
      return;
    }
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = isReduced ? REDUCED_STEP : 1;
    let shown: number | null = null;
    let stopListening = () => {};

    function listen() {
      // 重新監聽後 iOS 的角度起點可能改變，因此從頭讀取
      const readHeading = createHeadingReader();
      let smoothed: number | null = null;
      let smoothedAt = 0;
      const timer = setTimeout(() => setStatus("unavailable"), TIMEOUT);

      const handleOrientation = (event: DeviceOrientationEvent) => {
        const reading = readHeading(event, window.screen.orientation?.angle ?? 0);
        if (reading === null) {
          return;
        }
        clearTimeout(timer);
        if (reading === "raised") {
          setStatus("raised");
          return;
        }
        const heading = smoothHeading(smoothed, reading, event.timeStamp - smoothedAt);
        smoothed = heading;
        smoothedAt = event.timeStamp;
        const next = snapHeading(shown, heading, step);
        if (next !== shown) {
          shown = next;
          handleHeading(next);
        }
        setDirection((current) => snapHeading(current, heading, 45));
        setStatus("on");
      };

      for (const type of EVENTS) {
        window.addEventListener(type, handleOrientation);
      }
      return () => {
        clearTimeout(timer);
        for (const type of EVENTS) {
          window.removeEventListener(type, handleOrientation);
        }
      };
    }

    const handleVisibilityChange = () => {
      stopListening();
      if (!document.hidden) {
        stopListening = listen();
      }
    };
    handleVisibilityChange();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      stopListening();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isListening]);

  // 必須直接由點擊呼叫，iOS 只在使用者手勢內允許詢問
  async function start() {
    setDirection(null);
    setStatus("requesting");
    const isGranted = await requestPermission();
    // 等待詢問時可能已經按了停止
    setStatus((current) => {
      if (current !== "requesting") return current;
      return isGranted ? "waiting" : "denied";
    });
  }

  return { isSupported, status, direction, start, stop: () => setStatus("off") };
}
