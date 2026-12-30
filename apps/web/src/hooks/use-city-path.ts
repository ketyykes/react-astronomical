import { useSearchParams } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import { useRememberedCity } from "@/hooks/use-remembered-city";

/** 取得將路徑轉為目前語系的函式，一併帶著網址裡的觀測城市，網址沒有時帶上次選的；其他查詢參數是各頁專屬的，不帶 */
export function useCityPath() {
  const { toLocalizedPath } = useLocale();
  const [searchParams] = useSearchParams();
  const rememberedCity = useRememberedCity();
  const city = searchParams.get("city") ?? rememberedCity;

  return (path: string) => {
    const localizedPath = toLocalizedPath(path);
    if (!city) {
      return localizedPath;
    }
    const separator = path.includes("?") ? "&" : "?";
    return `${localizedPath}${separator}${new URLSearchParams({ city })}`;
  };
}
