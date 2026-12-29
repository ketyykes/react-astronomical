import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@react-astronomical/ui/components/navigation-menu";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { stripLocalePrefix } from "@/i18n/config";
import { getCurrentPage, NAV_CATEGORIES, type NavCategory } from "@/lib/navigation";

/** 寬螢幕的主導覽：依主題分類，展開後列出每一頁與說明；較窄時改用 MobileNav */
export function MainNav() {
  const { t } = useTranslation();
  const getCityPath = useCityPath();
  const { pathname } = useLocation();
  const currentPage = getCurrentPage(stripLocalePrefix(pathname));
  const [openCategory, setOpenCategory] = useState<NavCategory["key"] | null>(null);
  const isOpenedByHover = useRef(false);
  const isFirstClick = useRef(false);

  // 按上一頁或下一頁換頁時也要關閉
  useEffect(() => setOpenCategory(null), [pathname]);

  return (
    <NavigationMenu
      aria-label={t("nav.label")}
      popupLabel={openCategory ? t(`nav.categories.${openCategory}`) : undefined}
      value={openCategory}
      onValueChange={(category, details) => {
        // 元件在滑過展開 0.5 秒後，會把點擊當成要關閉；訪客常是為了展開才點的，因此第一次不關閉
        if (category === null && details.reason === "trigger-press" && isFirstClick.current) {
          details.cancel();
          return;
        }
        isOpenedByHover.current = details.reason === "trigger-hover";
        setOpenCategory(category);
      }}
      className="ml-6 hidden justify-start lg:flex noscript:hidden"
    >
      <NavigationMenuList>
        {NAV_CATEGORIES.map(({ key, pages }) => (
          <NavigationMenuItem key={key} value={key}>
            <NavigationMenuTrigger
              // 比元件的處理先執行；鍵盤觸發的 detail 是 0，每次都照常切換
              onClick={({ detail }) => {
                isFirstClick.current = isOpenedByHover.current && detail > 0;
                isOpenedByHover.current = false;
              }}
              aria-current={pages.some(({ path }) => path === currentPage) ? "true" : undefined}
              className="text-muted-foreground decoration-primary decoration-2 underline-offset-8 hover:text-foreground aria-[current=true]:text-foreground aria-[current=true]:underline data-popup-open:text-foreground"
            >
              {t(`nav.categories.${key}`)}
            </NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid w-xl grid-cols-2 gap-1 p-1">
                {pages.map(({ path, key: page }) => (
                  <li key={page}>
                    <NavigationMenuLink
                      active={path === currentPage}
                      closeOnClick
                      render={<Link to={getCityPath(path)} />}
                      className="group/link flex-col items-start gap-1 px-3 py-2.5 text-sm"
                    >
                      <span className="font-bold decoration-primary decoration-2 underline-offset-4 group-aria-[current=page]/link:underline">
                        {t(`nav.pages.${page}.name`)}
                      </span>{" "}
                      <span className="text-pretty text-muted-foreground">
                        {t(`nav.pages.${page}.note`)}
                      </span>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
