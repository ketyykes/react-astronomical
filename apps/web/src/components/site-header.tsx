import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE } from "@/i18n/config";

import { LanguageSwitcher } from "./language-switcher";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";
import { ALL_PAGES_ID } from "./site-footer";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <header className="border-b print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center px-4 sm:px-6">
        <Link
          to={getCityPath("/")}
          className="my-4 flex items-center gap-3 outline-offset-4 outline-ring focus-visible:outline-2"
        >
          <WellMark />
          <span className="flex items-baseline gap-2">
            <span className="text-lg font-bold">{t("site.name")}</span>{" "}
            {locale === DEFAULT_LOCALE && (
              <span lang="en" className="text-xs text-muted-foreground">
                {t("site.name", { lng: "en" })}
              </span>
            )}
          </span>
        </Link>
        <MainNav />
        {/* 負邊距抵銷圖示按鈕的內距，讓圖示對齊內容右緣；寬螢幕沒有漢堡按鈕，最右邊是較小的主題圖示 */}
        <div className="-mr-3 ml-auto flex items-center gap-1 lg:-mr-3.5">
          {/* 沒有 JavaScript 時選單打不開，改連到頁尾的索引 */}
          <a
            href={`#${ALL_PAGES_ID}`}
            className="hidden px-2 text-sm whitespace-nowrap underline decoration-border underline-offset-4 noscript:block"
          >
            {t("nav.allPages")}
          </a>
          <LanguageSwitcher />
          <ThemeToggle />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}

/** 品牌標記：從井底往上看，井口裡的仙后座五顆亮星，星點大小依亮度 */
function WellMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
      <circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M7 12 L11.5 20.5 L16 14 L21.5 19.5 L25 11"
        fill="none"
        strokeWidth="1"
        className="stroke-constellation"
      />
      <g className="fill-primary">
        <circle cx="7" cy="12" r="2" />
        <circle cx="11.5" cy="20.5" r="2.4" />
        <circle cx="16" cy="14" r="2.4" />
        <circle cx="21.5" cy="19.5" r="1.9" />
        <circle cx="25" cy="11" r="1.5" />
      </g>
    </svg>
  );
}
