import type { ProbeId } from "@/lib/astronomy/probes";

/** 任務現況：是否仍在通訊，以及對應的 NASA 說明；細節文字在語系檔的 list.status */
export const PROBE_MISSIONS: Record<ProbeId, { isActive: boolean; source: string }> = {
  "voyager-1": {
    isActive: true,
    source:
      "https://science.nasa.gov/blogs/voyager/2026/12/22/nasas-voyager-1-returns-science-data-to-earth-again/",
  },
  "voyager-2": {
    isActive: true,
    source:
      "https://www.nasa.gov/news-release/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/",
  },
  "pioneer-10": { isActive: false, source: "https://science.nasa.gov/mission/pioneer-10/" },
  "pioneer-11": { isActive: false, source: "https://science.nasa.gov/mission/pioneer-11/" },
  "new-horizons": {
    isActive: true,
    source:
      "https://science.nasa.gov/missions/new-horizons/nasas-new-horizons-spacecraft-wakes-from-hibernation-in-good-health/",
  },
};
