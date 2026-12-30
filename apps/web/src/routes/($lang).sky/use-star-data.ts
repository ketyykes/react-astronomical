import { useCallback, useEffect, useState } from "react";

import type { StarData } from "@/lib/astronomy/sky-frame";

/** 恆星資料只有換時刻時才需要，因此 isNeeded 時才下載；另外回傳提早下載的函式 */
export function useStarData(isNeeded: boolean) {
  const [stars, setStars] = useState<StarData | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(() => {
    import("@/lib/astronomy/star-data.json").then(
      (module) => {
        setStars(module.default as unknown as StarData);
        setHasFailed(false);
      },
      () => setHasFailed(true),
    );
  }, []);

  useEffect(() => {
    if (isNeeded) load();
  }, [isNeeded, load]);

  return { stars, load, hasFailed: hasFailed && isNeeded };
}
