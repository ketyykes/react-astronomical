import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { stripLocalePrefix } from "@/i18n/config";
import { getCurrentPage, type NavCategory } from "@/lib/navigation";

/** 一個分類裡的所有頁面，只有名稱；手機選單與頁尾索引共用 */
export function NavLinks({
  category,
  className,
  linkClassName,
  onNavigate,
}: {
  category: NavCategory;
  className: string;
  linkClassName: string;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation();
  const getCityPath = useCityPath();
  const currentPage = getCurrentPage(stripLocalePrefix(useLocation().pathname));

  return (
    <ul className={className}>
      {category.pages.map(({ path, key }) => (
        <li key={key}>
          <Link
            to={getCityPath(path)}
            aria-current={path === currentPage ? "page" : undefined}
            onClick={onNavigate}
            className={linkClassName}
          >
            {t(`nav.pages.${key}.name`)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
