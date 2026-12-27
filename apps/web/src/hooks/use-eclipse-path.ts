import { useSearchParams } from "react-router";

import { useLocale } from "@/hooks/use-locale";

/** 取得日月食專頁（未指定時為列表頁）路徑的函式，網址有指定城市時一併帶過去 */
export function useEclipsePath() {
  const { toLocalizedPath } = useLocale();
  const [searchParams] = useSearchParams();
  const city = searchParams.get("city");
  const search = city === null ? "" : `?${new URLSearchParams({ city })}`;

  return (slug?: string) =>
    `${toLocalizedPath(slug === undefined ? "/eclipses" : `/eclipses/${slug}`)}${search}`;
}
