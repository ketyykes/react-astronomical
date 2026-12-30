import { createContext, use } from "react";
import { useTranslation } from "react-i18next";

import { STATION_PATHS, type StationId } from "@/lib/astronomy/station";

export const StationContext = createContext<StationId>("iss");

/** 這一頁是哪一座太空站，以及它的名稱與網址（不含語系前綴） */
export function useStation() {
  const { t } = useTranslation("iss");
  const id = use(StationContext);
  return { id, name: t(`station.${id}`), path: STATION_PATHS[id] };
}
