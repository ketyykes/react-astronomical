import { useSearchParams } from "react-router";

import { useLocale } from "@/hooks/use-locale";

/** 取得將路徑轉為目前語系的函式，網址有指定觀測城市時一併帶過去；其他查詢參數是各頁專屬的，不帶 */
export function useCityPath() {
  const { toLocalizedPath } = useLocale();
  const [searchParams] = useSearchParams();
  const city = searchParams.get("city");
  const search = city ? `?${new URLSearchParams({ city })}` : "";

  return (path: string) => `${toLocalizedPath(path)}${search}`;
}
