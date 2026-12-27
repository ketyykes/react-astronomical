import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";

const LINK_CLASS =
  "group flex items-center gap-3 py-4 outline-ring focus-visible:outline-2 sm:max-w-1/2";
const NAME_CLASS =
  "block font-bold underline decoration-transparent underline-offset-4 group-hover:decoration-current";

export function AdjacentShowers({
  previous,
  next,
}: {
  previous: MeteorShowerId;
  next: MeteorShowerId;
}) {
  const { t } = useTranslation("meteors");
  const getCityPath = useCityPath();

  return (
    <nav
      aria-label={t("detail.adjacent.label")}
      className="flex flex-col border-y max-sm:divide-y sm:flex-row sm:justify-between sm:gap-6"
    >
      <Link to={getCityPath(`/meteor-showers/${previous}`)} className={LINK_CLASS}>
        <ChevronLeft aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span>
          <span className="text-sm text-muted-foreground">{t("detail.adjacent.previous")}</span>{" "}
          <span className={NAME_CLASS}>{t(`names.${previous}`)}</span>
        </span>
      </Link>
      <Link
        to={getCityPath(`/meteor-showers/${next}`)}
        className={`${LINK_CLASS} max-sm:justify-between sm:ml-auto sm:text-right`}
      >
        <span>
          <span className="text-sm text-muted-foreground">{t("detail.adjacent.next")}</span>{" "}
          <span className={NAME_CLASS}>{t(`names.${next}`)}</span>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </nav>
  );
}
