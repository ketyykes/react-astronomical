import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";

import type { EclipseSummary } from "../eclipse-details.server";
import { getEclipseName } from "../eclipse-text";

const LINK_CLASS =
  "group flex items-center gap-3 py-4 outline-ring focus-visible:outline-2 sm:max-w-1/2";
const NAME_CLASS =
  "block font-bold underline decoration-transparent underline-offset-4 group-hover:decoration-current";

export function AdjacentEclipses({
  previous,
  next,
}: {
  previous: EclipseSummary | null;
  next: EclipseSummary | null;
}) {
  const { t } = useTranslation("eclipses");
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <nav
      aria-label={t("detail.adjacent.label")}
      className="flex flex-col border-y max-sm:divide-y sm:flex-row sm:justify-between sm:gap-6"
    >
      {previous && (
        <Link to={getCityPath(`/eclipses/${previous.slug}`)} className={LINK_CLASS}>
          <ChevronLeft aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span>
            <span className="text-sm text-muted-foreground">{t("detail.adjacent.previous")}</span>{" "}
            <span className={NAME_CLASS}>{getEclipseName(t, locale, previous)}</span>
          </span>
        </Link>
      )}
      {next && (
        <Link
          to={getCityPath(`/eclipses/${next.slug}`)}
          className={`${LINK_CLASS} max-sm:justify-between sm:ml-auto sm:text-right`}
        >
          <span>
            <span className="text-sm text-muted-foreground">{t("detail.adjacent.next")}</span>{" "}
            <span className={NAME_CLASS}>{getEclipseName(t, locale, next)}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      )}
    </nav>
  );
}
