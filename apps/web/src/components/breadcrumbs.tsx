import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";

/** 專頁標題上方的麵包屑：上一層的連結與目前頁面 */
export function Breadcrumbs({
  parent,
  current,
}: {
  parent: { path: string; name: string };
  current: string;
}) {
  const { t } = useTranslation();
  const getCityPath = useCityPath();

  return (
    <nav aria-label={t("breadcrumbs")}>
      <ol className="flex flex-wrap gap-x-2 text-sm text-muted-foreground">
        <li>
          <Link
            to={getCityPath(parent.path)}
            className="inline-block py-1.5 underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {parent.name}
          </Link>
        </li>
        <li aria-hidden className="py-1.5">
          /
        </li>
        <li aria-current="page" className="py-1.5">
          {current}
        </li>
      </ol>
    </nav>
  );
}
