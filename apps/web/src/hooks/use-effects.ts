import { useSyncExternalStore } from "react";

const STORAGE_KEY = "effects";
// 裝置跑不動只記在這次瀏覽，下次再試
const SLOW_KEY = "effects-slow";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** 開啟，或關閉的原因：自己關閉、系統偏好減少動態、省流量、裝置跑不動 */
export type EffectsState = "on" | "off" | "reduced" | "saving" | "slow";

/** 自己的選擇優先；沒有選過時才依系統與裝置決定 */
export function resolveEffects({
  choice,
  isReduced,
  isSaving,
  isSlow,
}: {
  choice: string | null;
  isReduced: boolean;
  isSaving: boolean;
  isSlow: boolean;
}): EffectsState {
  if (choice === "on" || choice === "off") return choice;
  if (isReduced) return "reduced";
  if (isSaving) return "saving";
  return isSlow ? "slow" : "on";
}

/**
 * 放在 head 執行，畫面出現前就在 <html> 寫好 data-effects，CSS 由此決定要不要播放。
 * 沒有這個屬性代表不執行 JavaScript，一律是靜態畫面。判斷要與 resolveEffects 相同
 */
export const EFFECTS_SCRIPT = `{const r=(s,k)=>{try{return s().getItem(k)}catch{return null}},c=r(()=>localStorage,"${STORAGE_KEY}"),n=typeof navigator==="undefined"?{}:navigator;document.documentElement.dataset.effects=c==="on"||c==="off"?c:matchMedia("${REDUCED_QUERY}").matches||n.connection?.saveData||r(()=>sessionStorage,"${SLOW_KEY}")?"off":"on"}`;

const listeners = new Set<() => void>();
// 不允許儲存的瀏覽器，選擇只留在這一頁
let memoryChoice: string | null = null;
let isSlowNow = false;

function read(getStorage: () => Storage, key: string): string | null {
  try {
    return getStorage().getItem(key);
  } catch {
    return null;
  }
}

function getSnapshot(): EffectsState {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return resolveEffects({
    choice: memoryChoice ?? read(() => localStorage, STORAGE_KEY),
    isReduced: window.matchMedia(REDUCED_QUERY).matches,
    isSaving: connection?.saveData === true,
    isSlow: isSlowNow || read(() => sessionStorage, SLOW_KEY) !== null,
  });
}

function update() {
  document.documentElement.dataset.effects = getSnapshot() === "on" ? "on" : "off";
  for (const listener of listeners) listener();
}

// 其他分頁改了選擇，這一頁記得的就不算數
function handleStorage({ key }: StorageEvent) {
  if (key === STORAGE_KEY || key === null) {
    memoryChoice = null;
    update();
  }
}

// 每次查詢都是新的物件，要留著同一個才能取消監聽
let reducedQuery: MediaQueryList | null = null;

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    reducedQuery ??= window.matchMedia(REDUCED_QUERY);
    reducedQuery.addEventListener("change", update);
    window.addEventListener("storage", handleStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      reducedQuery?.removeEventListener("change", update);
      window.removeEventListener("storage", handleStorage);
    }
  };
}

/** 記住訪客自己的選擇，立即生效 */
export function setEffects(isOn: boolean) {
  const choice = isOn ? "on" : "off";
  memoryChoice = choice;
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // 瀏覽器不允許儲存時，只在這一頁有效
  }
  update();
}

/** 特效是不是訪客自己選擇開啟的 */
export function hasChosenEffects(): boolean {
  return (memoryChoice ?? read(() => localStorage, STORAGE_KEY)) === "on";
}

/** 裝置來不及繪製；訪客自己選擇開啟時不理會 */
export function reportSlowEffects() {
  isSlowNow = true;
  try {
    sessionStorage.setItem(SLOW_KEY, "1");
  } catch {
    // 瀏覽器不允許儲存時，只在這一頁有效
  }
  update();
}

/** 事件處理函式裡使用：自動出現的動畫與過場要不要播放 */
export function hasEffects(): boolean {
  return getSnapshot() === "on";
}

/** 訪客自己按下播放的內容要不要改成少量、分段的動作：系統偏好減少動態，而且沒有自己開啟特效 */
export function isMotionReduced(): boolean {
  return !hasEffects() && window.matchMedia(REDUCED_QUERY).matches;
}

/** 目前的特效狀態；伺服器輸出與 hydration 完成前是 null，畫面是靜態的 */
export function useEffects(): EffectsState | null {
  return useSyncExternalStore<EffectsState | null>(subscribe, getSnapshot, () => null);
}
