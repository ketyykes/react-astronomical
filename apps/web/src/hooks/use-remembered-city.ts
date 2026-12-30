import { useSyncExternalStore } from "react";

import { CITIES, type CityId } from "@/lib/cities";

const STORAGE_KEY = "city";
const listeners = new Set<() => void>();

/**
 * 網址沒有指定城市時，換成上次選的城市再載入一次，城市選單與內容才會一致。
 * 放在 head 的最前面執行，只加在有觀測城市的頁面；預設的城市不必換
 */
export const CITY_SCRIPT = `try{const c=localStorage.getItem("${STORAGE_KEY}"),q=new URLSearchParams(location.search);if(${JSON.stringify(CITIES.slice(1).map(({ id }) => id))}.includes(c)&&!q.has("city")){q.set("city",c);location.replace("?"+q+location.hash)}}catch{}`;

/** 記住使用者自己選的城市；別人分享的網址裡的城市不算 */
export function rememberCity(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // 瀏覽器不允許儲存時，只是下次不會記得
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): CityId | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return CITIES.slice(1).find(({ id }) => id === saved)?.id ?? null;
  } catch {
    return null;
  }
}

/** 上次選的城市；沒選過或選的是預設城市時為 null，伺服器輸出時也是 null */
export function useRememberedCity(): CityId | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
