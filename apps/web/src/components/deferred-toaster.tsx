import { lazy, Suspense, useEffect, useState } from "react";

const Toaster = lazy(async () => {
  const module = await import("@react-astronomical/ui/components/sonner");
  return { default: module.Toaster };
});

/** 通知只有登入與註冊會用到，頁面載入完才下載，不和內容搶頻寬 */
export function DeferredToaster() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const load = () => setIsLoaded(true);
    if (document.readyState === "complete") {
      load();
      return;
    }
    window.addEventListener("load", load, { once: true });
    return () => window.removeEventListener("load", load);
  }, []);

  if (!isLoaded) return null;
  return (
    <Suspense>
      <Toaster richColors />
    </Suspense>
  );
}
