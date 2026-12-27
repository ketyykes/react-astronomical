import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";

const LINK_CLASS =
  "group flex items-center gap-3 py-4 outline-ring focus-visible:outline-2 sm:max-w-1/2";
const NAME_CLASS =
  "block font-bold underline decoration-transparent underline-offset-4 group-hover:decoration-current";

interface AdjacentItem {
  path: string;
  // 名稱上方的小字，例如「上一次」
  label: string;
  name: string;
}

/** 專頁結尾的前後項連結；沒有前一項或後一項時為 null */
export function AdjacentLinks({
  label,
  previous,
  next,
}: {
  label: string;
  previous: AdjacentItem | null;
  next: AdjacentItem | null;
}) {
  const getCityPath = useCityPath();

  return (
    <nav
      aria-label={label}
      className="flex flex-col border-y max-sm:divide-y sm:flex-row sm:justify-between sm:gap-6"
    >
      {previous && (
        <Link to={getCityPath(previous.path)} className={LINK_CLASS}>
          <ChevronLeft aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span>
            <span className="text-sm text-muted-foreground">{previous.label}</span>{" "}
            <span className={NAME_CLASS}>{previous.name}</span>
          </span>
        </Link>
      )}
      {next && (
        <Link
          to={getCityPath(next.path)}
          className={`${LINK_CLASS} max-sm:justify-between sm:ml-auto sm:text-right`}
        >
          <span>
            <span className="text-sm text-muted-foreground">{next.label}</span>{" "}
            <span className={NAME_CLASS}>{next.name}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      )}
    </nav>
  );
}
