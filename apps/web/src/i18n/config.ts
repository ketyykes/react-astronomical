export const DEFAULT_LOCALE = "zh-TW";
export const SUPPORTED_LOCALES = ["zh-TW", "en"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

/**
 * 將網址的語系前綴轉為語系；預設語系不加前綴，因此沒有前綴時回傳預設語系。
 * 不支援的前綴（包含多餘的 /zh-TW）回傳 null。
 */
export function parseLocalePrefix(prefix: string | undefined): Locale | null {
  if (prefix === undefined) return DEFAULT_LOCALE;
  if (prefix === DEFAULT_LOCALE) return null;
  return SUPPORTED_LOCALES.find((locale) => locale === prefix) ?? null;
}

/** 從網址路徑取得語系，無法辨識時使用預設語系 */
export function getLocaleFromPathname(pathname: string): Locale {
  // React Router 換頁時會請求 /en.data、/en/login.data 這類網址
  const [, prefix] = pathname.replace(/\.data$/, "").split("/");
  return parseLocalePrefix(prefix) ?? DEFAULT_LOCALE;
}

/** 將不含語系的路徑轉為指定語系的路徑，例如 ("/login", "en") → "/en/login" */
export function localizePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path;
  if (path === "/") return `/${locale}`;
  return `/${locale}${path}`;
}

/** 移除路徑的語系前綴，例如 "/en/login" → "/login" */
export function stripLocalePrefix(pathname: string): string {
  const locale = getLocaleFromPathname(pathname);
  if (locale === DEFAULT_LOCALE) return pathname;
  return pathname.slice(`/${locale}`.length) || "/";
}
