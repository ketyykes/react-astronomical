import { useEffect, useState } from "react";
import { useNavigation, useSearchParams } from "react-router";

import { type DilationParams, parseDilationParams } from "@/lib/physics/time-dilation";

// 停手這麼久之後才更新網址
const WRITE_DELAY = 300;

/** 計算條件以網址參數為準；滑桿的變更先反映在畫面，停手後才寫回網址 */
export function useDilationParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isNavigating = useNavigation().state !== "idle";
  const search = searchParams.toString();
  const [changes, setChanges] = useState<Partial<DilationParams>>({});
  const [lastSearch, setLastSearch] = useState(search);
  const [writtenSearch, setWrittenSearch] = useState<string | null>(null);

  // 點連結或上一頁使網址改變時以網址為準；自己寫入的不算，否則會蓋掉還在拖曳的值
  if (search !== lastSearch) {
    setLastSearch(search);
    setWrittenSearch(null);
    if (search !== writtenSearch) {
      setChanges({});
    }
  }

  /** 改變部分條件後的查詢字串，保留其他查詢參數 */
  function getSearch(nextChanges: Partial<DilationParams>): string {
    const next = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries({ ...changes, ...nextChanges })) {
      next.set(name, String(value));
    }
    return next.toString();
  }

  const nextSearch = getSearch({});

  useEffect(() => {
    // 換頁途中寫入網址會取消換頁；如果換頁後仍在這一頁，會重新計時
    if (nextSearch === search || isNavigating) {
      return;
    }
    const timer = setTimeout(() => {
      // 剛點了連結、畫面還沒跟上時，不可用舊的條件蓋掉新網址；畫面更新後若仍需寫入會重新計時
      if (new URLSearchParams(window.location.search).toString() !== search) {
        return;
      }
      setWrittenSearch(nextSearch);
      setSearchParams(nextSearch, { replace: true, preventScrollReset: true });
    }, WRITE_DELAY);
    return () => clearTimeout(timer);
  }, [nextSearch, search, isNavigating, setSearchParams]);

  const urlParams = parseDilationParams(searchParams);

  return {
    params: { ...urlParams, ...changes },
    urlParams,
    search,
    getSearch,
    change: (nextChanges: Partial<DilationParams>) =>
      setChanges((current) => ({ ...current, ...nextChanges })),
  };
}

export type DilationState = ReturnType<typeof useDilationParams>;
