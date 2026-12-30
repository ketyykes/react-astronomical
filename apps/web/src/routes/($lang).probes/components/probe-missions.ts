import type { ProbeId } from "@/lib/astronomy/probes";

/**
 * 對應的 NASA 說明。isSilent 是已經確定失聯的，最後一次聯絡的日期在語系檔的 list.lastContact；
 * 其他探測器的現況會變，只連到 NASA，不寫在這裡
 */
export const PROBE_MISSIONS: Record<ProbeId, { isSilent: boolean; source: string }> = {
  "voyager-1": {
    isSilent: false,
    source: "https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/",
  },
  "voyager-2": {
    isSilent: false,
    source: "https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/",
  },
  "pioneer-10": { isSilent: true, source: "https://science.nasa.gov/mission/pioneer-10/" },
  "pioneer-11": { isSilent: true, source: "https://science.nasa.gov/mission/pioneer-11/" },
  "new-horizons": { isSilent: false, source: "https://science.nasa.gov/mission/new-horizons/" },
};
