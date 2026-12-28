import type { ReactNode } from "react";
import { Link } from "react-router";

import { usePlanetSearch } from "../use-selected-planet";

/** 清單中的行星；加入瀏覽紀錄，按上一頁會回到清單原本的位置 */
export function PlanetLink({
  id,
  isSelected,
  children,
}: {
  id: string;
  isSelected: boolean;
  children: ReactNode;
}) {
  const getPlanetSearch = usePlanetSearch();

  return (
    <Link
      to={{ search: getPlanetSearch(id) }}
      state={{ isFromList: true }}
      preventScrollReset
      aria-current={isSelected ? "true" : undefined}
      className="inline-block py-3 font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2 aria-current:decoration-primary aria-current:decoration-2"
    >
      {children}
    </Link>
  );
}
