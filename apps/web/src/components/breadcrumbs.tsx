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
            className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {parent.name}
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
