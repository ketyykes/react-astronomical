import { useLocation } from "react-router";

import { getLocaleFromPathname, localizePath } from "@/i18n/config";

/** 取得目前語系，以及將路徑轉為目前語系的函式 */
export function useLocale() {
  const { pathname } = useLocation();
  const locale = getLocaleFromPathname(pathname);

  return {
    locale,
    toLocalizedPath: (path: string) => localizePath(path, locale),
  };
}
