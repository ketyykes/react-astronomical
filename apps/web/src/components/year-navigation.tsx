import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";

const LINK_CLASS =
  "flex h-11 items-center gap-1 border border-input px-3 tabular-nums outline-none not-first:-ml-px hover:bg-muted focus-visible:z-10 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50";

/** 標題下方的前後年份，不必捲到頁尾就能切換；沒有前一年或後一年時為 null */
export function YearNavigation({
  label,
  path,
  previousYear,
  nextYear,
}: {
  label: string;
  // 年份之前的路徑，例如 /calendar
  path: string;
  previousYear: number | null;
  nextYear: number | null;
}) {
  const getCityPath = useCityPath();

  return (
    <nav aria-label={label} className="flex">
      {previousYear && (
        <Link to={getCityPath(`${path}/${previousYear}`)} preventScrollReset className={LINK_CLASS}>
          <ChevronLeft aria-hidden className="size-4" />
          {previousYear}
        </Link>
      )}
      {nextYear && (
        <Link to={getCityPath(`${path}/${nextYear}`)} preventScrollReset className={LINK_CLASS}>
          {nextYear}
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
    </nav>
  );
}
