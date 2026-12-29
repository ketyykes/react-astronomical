import { buttonVariants } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { Link, useLocation } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import { localizePath, stripLocalePrefix, type Locale } from "@/i18n/config";

const NEXT_LOCALE: Record<Locale, { locale: Locale; label: string }> = {
  "zh-TW": { locale: "en", label: "English" },
  en: { locale: "zh-TW", label: "中文" },
};

export function LanguageSwitcher() {
  const { pathname, search } = useLocation();
  const { locale } = useLocale();
  const next = NEXT_LOCALE[locale];

  // 整頁重新載入，讓伺服器以新語系渲染
  return (
    <Link
      to={{ pathname: localizePath(stripLocalePrefix(pathname), next.locale), search }}
      reloadDocument
      // 伺服器不知道網址的錨點，點選時才加上
      onClick={(event) => {
        event.currentTarget.hash = window.location.hash;
      }}
      lang={next.locale}
      hrefLang={next.locale}
      className={cn(buttonVariants({ variant: "ghost" }), "h-11")}
    >
      {next.label}
    </Link>
  );
}
