import { useState } from "react";
import { useSearchParams } from "react-router";

import { useSearchWriter } from "@/hooks/use-search-writer";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";

const DEFAULT_PLANET = "proxima-cen-b";

/** 選取行星的網址參數，保留其他參數 */
export function usePlanetSearch() {
  const [searchParams] = useSearchParams();

  return (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("planet", id);
    return `?${next}`;
  };
}

/**
 * 選取的行星以網址的 planet 為準；在圖上選取時先反映在畫面，停手後才寫回網址。
 * planets 裡找不到時使用預設的行星
 */
export function useSelectedPlanet(planets: Exoplanet[]) {
  const [searchParams] = useSearchParams();
  const getPlanetSearch = usePlanetSearch();
  const urlId = searchParams.get("planet") ?? DEFAULT_PLANET;
  const [pickedId, setPickedId] = useState<string | null>(null);

  const isWritten = pickedId === null || pickedId === urlId;
  useSearchWriter(isWritten ? null : getPlanetSearch(pickedId).slice(1), () => setPickedId(null));

  const id = pickedId ?? urlId;
  const found = planets.find((planet) => planet.id === id);

  return {
    selected: found ?? planets.find((planet) => planet.id === DEFAULT_PLANET)!,
    // 網址指定的行星不在目前的資料裡
    isMissing: found === undefined,
    select: setPickedId,
  };
}
