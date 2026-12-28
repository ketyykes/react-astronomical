import { useEffect, useState } from "react";

const MESSAGE_DURATION = 2000;

/** 複製文字到剪貼簿；status 為最近一次的結果，兩秒後恢復為 idle */
export function useCopy() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") {
      return;
    }
    const timer = setTimeout(() => setStatus("idle"), MESSAGE_DURATION);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      // 瀏覽器在非 HTTPS 網頁沒有剪貼簿，也會到這裡
      setStatus("failed");
    }
  }

  return { status, copy };
}
