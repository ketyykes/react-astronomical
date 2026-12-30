import { useSearchParams } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import { useHasCity, useRememberedCity } from "@/hooks/use-remembered-city";

/** 取得將路徑轉為目前語系的函式，一併帶著網址裡的觀測城市，網址沒有時，沒有城市的頁面帶上次選的，有城市的頁面顯示的就是預設城市；其他查詢參數是各頁專屬的，不帶 */
export function useCityPath() {
  const { toLocalizedPath } = useLocale();
  const [searchParams] = useSearchParams();
  const rememberedCity = useRememberedCity();
  const hasCity = useHasCity();
  const city = searchParams.get("city") ?? (hasCity ? null : rememberedCity);

  return (path: string) => {
    const localizedPath = toLocalizedPath(path);
    if (!city) {
      return localizedPath;
    }
    // 錨點要留在查詢參數後面
    const [pathWithSearch, hash] = localizedPath.split("#");
    const separator = path.includes("?") ? "&" : "?";
    const cityPath = `${pathWithSearch}${separator}${new URLSearchParams({ city })}`;
    return hash === undefined ? cityPath : `${cityPath}#${hash}`;
  };
}
