import { useState } from "react";
import { useSearchParams } from "react-router";

import { useSearchWriter } from "@/hooks/use-search-writer";
import { type DilationParams, parseDilationParams } from "@/lib/physics/time-dilation";

/** 計算條件以網址參數為準；滑桿的變更先反映在畫面，停手後才寫回網址 */
export function useDilationParams() {
  const [searchParams] = useSearchParams();
  const [changes, setChanges] = useState<Partial<DilationParams>>({});

  /** 改變部分條件後的查詢字串，保留其他查詢參數 */
  function getSearch(nextChanges: Partial<DilationParams>): string {
    const next = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries({ ...changes, ...nextChanges })) {
      next.set(name, String(value));
    }
    return next.toString();
  }

  useSearchWriter(getSearch({}), () => setChanges({}));

  const urlParams = parseDilationParams(searchParams);

  return {
    params: { ...urlParams, ...changes },
    urlParams,
    search: searchParams.toString(),
    getSearch,
    change: (nextChanges: Partial<DilationParams>) =>
      setChanges((current) => ({ ...current, ...nextChanges })),
  };
}

export type DilationState = ReturnType<typeof useDilationParams>;
