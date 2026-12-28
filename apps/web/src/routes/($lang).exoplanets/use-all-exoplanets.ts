import { useEffect, useState } from "react";

import { type Exoplanet, type ExoplanetFile, parseExoplanets } from "@/lib/exoplanets/exoplanets";

export type LoadStatus = "loading" | "ready" | "failed";

/** 需要時才載入全部行星；planets 在載入完成前是 null */
export function useAllExoplanets(isNeeded: boolean) {
  const [planets, setPlanets] = useState<Exoplanet[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isNeeded) {
      return;
    }
    const controller = new AbortController();

    async function load() {
      const response = await fetch("/data/exoplanets.json", { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      setPlanets(parseExoplanets((await response.json()) as ExoplanetFile));
    }

    load().catch(() => {
      if (!controller.signal.aborted) {
        setHasFailed(true);
      }
    });
    return () => controller.abort();
  }, [isNeeded]);

  let status: LoadStatus = "loading";
  if (planets) {
    status = "ready";
  } else if (hasFailed) {
    status = "failed";
  }
  return { planets, status };
}
