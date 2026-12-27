import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useSearchParams } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import { stripLocalePrefix } from "@/i18n/config";
import { NAV_ITEMS } from "@/lib/navigation";

// 可捲動提示的淡出寬度（px）
const FADE_WIDTH = 24;

/** 只在還有內容的那一側淡出 */
function updateFade(nav: HTMLElement) {
  const hasMoreLeft = nav.scrollLeft > 0;
  // 容許 1px 的小數捨入誤差
  const hasMoreRight = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
  nav.style.setProperty("--fade-left", `${hasMoreLeft ? FADE_WIDTH : 0}px`);
  nav.style.setProperty("--fade-right", `${hasMoreRight ? FADE_WIDTH : 0}px`);
}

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
  const navRef = useRef<HTMLElement>(null);

  // 載入或換頁時，只捲動導覽列本身讓目前單元可見（scrollIntoView 會連整頁一起捲）
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector("[aria-current=page]");
    if (!nav || !current) return;
    const navRect = nav.getBoundingClientRect();
    const rect = current.getBoundingClientRect();
    if (rect.left < navRect.left + FADE_WIDTH || rect.right > navRect.right - FADE_WIDTH) {
      // 置中，超出可捲動範圍時瀏覽器會自動限制
      nav.scrollLeft += rect.left + rect.width / 2 - (navRect.left + navRect.width / 2);
    }
  }, [pathname]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    // 導覽列或清單尺寸改變時重新判斷；開始觀察時也會執行一次
    const observer = new ResizeObserver(() => updateFade(nav));
    observer.observe(nav);
    observer.observe(nav.firstElementChild!);
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      ref={navRef}
      onScroll={(event) => updateFade(event.currentTarget)}
      aria-label={t("nav.label")}
      className="order-last -mx-4 grow basis-full overflow-x-auto mask-[linear-gradient(to_right,transparent,black_var(--fade-left,0px),black_calc(100%-var(--fade-right,0px)),transparent)] px-1 [scrollbar-width:none] sm:-mx-6 sm:px-3 xl:order-none xl:mx-0 xl:ml-6 xl:min-w-0 xl:flex-1 xl:basis-0 xl:px-0"
    >
      <ul className="flex w-max">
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
