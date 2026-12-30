import { startTransition, useEffect, useState } from "react";
import { useNavigation, useSearchParams } from "react-router";

// 停手這麼久之後才更新網址
const WRITE_DELAY = 300;

/**
 * 停手後把 nextSearch 寫回網址，不增加瀏覽紀錄；null 表示現在不寫。
 * 點連結或上一頁使網址改變時呼叫 onSearchChange，畫面要改以網址為準；它在渲染期間執行，只能更新呼叫端的 state
 */
export function useSearchWriter(nextSearch: string | null, onSearchChange: () => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const isNavigating = useNavigation().state !== "idle";
  const search = searchParams.toString();
  const [lastSearch, setLastSearch] = useState(search);
  const [writtenSearch, setWrittenSearch] = useState<string | null>(null);
  // 停手夠久、可以寫入的條件，base 是當時的網址
  const [due, setDue] = useState<{ base: string; next: string } | null>(null);

  // 自己寫入的不算，否則會蓋掉還在拖曳的值
  if (search !== lastSearch) {
    setLastSearch(search);
    setWrittenSearch(null);
    if (search !== writtenSearch) {
      onSearchChange();
    }
  }

  useEffect(() => {
    // 換頁途中寫入網址會取消換頁；如果換頁後仍在這一頁，會重新計時
    if (nextSearch === null || nextSearch === search || isNavigating) {
      return;
    }
    const timer = setTimeout(() => {
      // 畫面忙碌時，換頁已經開始而 isNavigating 還沒更新。換頁的狀態以 transition 更新，
      // 這裡排在它後面，下一次渲染時兩者都已生效，才不會寫入網址而取消換頁
      startTransition(() => setDue({ base: search, next: nextSearch }));
    }, WRITE_DELAY);
    return () => clearTimeout(timer);
  }, [nextSearch, search, isNavigating]);

  useEffect(() => {
    if (due === null || isNavigating || due.base !== search || due.next !== nextSearch) {
      return;
    }
    // 剛點了連結、畫面還沒跟上時，不可用舊的條件蓋掉新網址；畫面更新後若仍需寫入會重新計時
    if (new URLSearchParams(window.location.search).toString() !== search) {
      return;
    }
    setDue(null);
    setWrittenSearch(due.next);
    setSearchParams(due.next, { replace: true, preventScrollReset: true });
  }, [due, nextSearch, search, isNavigating, setSearchParams]);
}
