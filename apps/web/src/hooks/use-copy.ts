import { useEffect, useState } from "react";

const MESSAGE_DURATION = 2000;

/** 複製文字到剪貼簿；status 為最近一次的結果，成功時兩秒後恢復為 idle，失敗的說明要留著讓人照做 */
export function useCopy() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status !== "copied") {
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
