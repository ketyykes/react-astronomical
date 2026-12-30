import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { stripLocalePrefix } from "@/i18n/config";
import { NAV_CATEGORIES, type NavPageKey, type NavPath, RELATED_PAGES } from "@/lib/navigation";

const PAGES = NAV_CATEGORIES.flatMap<{
  path: NavPath;
  key: NavPageKey;
}>(({ pages }) => [...pages]);

/** 頁面結尾的下一步：三個相關頁面的名稱與說明；專頁有自己的前後連結，不顯示 */
export function RelatedPages() {
  const { t } = useTranslation();
  const getCityPath = useCityPath();
  const { pathname } = useLocation();
  // 整年天象會轉到 /calendar/<年>
  const path = stripLocalePrefix(pathname).replace(/^\/calendar\/\d{4}$/, "/calendar");
  const related = RELATED_PAGES[path as NavPath];
  if (!related) return null;

  return (
    <nav aria-labelledby="related-pages" className="mt-12 border-t pt-8 lg:mt-16 print:hidden">
      <h2 id="related-pages" className="text-2xl font-bold">
        {t("relatedPages")}
      </h2>
      <ul className="mt-4 grid gap-x-12 sm:grid-cols-3">
        {related.map((path) => {
          const { key } = PAGES.find((page) => page.path === path)!;
          return (
            <li key={path} className="max-sm:border-b">
              <Link
                to={getCityPath(path)}
                className="group block py-3 outline-ring focus-visible:outline-2"
              >
                <span className="font-bold underline decoration-input underline-offset-4 group-hover:decoration-current">
                  {t(`nav.pages.${key}.name`)}
                </span>{" "}
                <span className="mt-1 block text-sm leading-relaxed text-pretty text-muted-foreground">
                  {t(`nav.pages.${key}.note`)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
