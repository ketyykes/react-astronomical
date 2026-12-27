import { useTranslation } from "react-i18next";
import { Link, useLocation, useSearchParams } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import { stripLocalePrefix } from "@/i18n/config";
import { NAV_ITEMS } from "@/lib/navigation";

/** 主導覽：窄螢幕自成一列並可橫向捲動，寬螢幕與品牌同列 */
export function MainNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const { toLocalizedPath } = useLocale();
  const currentPath = stripLocalePrefix(pathname);
  // 換單元時只帶觀測城市，其他查詢參數是各頁專屬的
  const city = searchParams.get("city");
  const citySearch = city ? `?${new URLSearchParams({ city })}` : "";

  return (
    <nav
      aria-label={t("nav.label")}
      className="order-last -mx-4 basis-full overflow-x-auto px-1 [scrollbar-width:none] sm:-mx-6 sm:px-3 lg:order-none lg:mx-0 lg:ml-6 lg:min-w-0 lg:flex-1 lg:basis-0 lg:px-0"
    >
      <ul className="flex">
        {NAV_ITEMS.map(({ path, key }) => {
          // 子頁也算在所屬單元；首頁的前綴是 "//"，因此只有完全相符時成立
          const isCurrent = currentPath === path || currentPath.startsWith(`${path}/`);

          return (
            <li key={key} className="shrink-0">
              <Link
                to={{ pathname: toLocalizedPath(path), search: citySearch }}
                aria-current={isCurrent ? "page" : undefined}
                className="flex h-11 min-w-11 items-center justify-center px-3 text-sm whitespace-nowrap text-muted-foreground decoration-primary decoration-2 underline-offset-8 -outline-offset-2 outline-ring hover:text-foreground focus-visible:outline-2 aria-[current=page]:text-foreground aria-[current=page]:underline"
              >
                {t(`nav.${key}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
