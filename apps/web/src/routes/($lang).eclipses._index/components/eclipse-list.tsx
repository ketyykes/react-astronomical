import { cn } from "@react-astronomical/ui/lib/utils";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { ContentSection } from "@/components/content-section";
import { EclipseGlyph } from "@/components/eclipse-glyph";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { getPercent } from "@/lib/eclipse-format";
import { formatDate } from "@/lib/format-time";

import type { UpcomingEclipse, UpcomingYear } from "../city-eclipses.server";

export function EclipseList({
  years,
  hiddenCount,
  city,
  visibleOnly,
}: {
  years: UpcomingYear[];
  // 看不到或難以察覺的次數
  hiddenCount: number;
  city: City;
  visibleOnly: boolean;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);

  return (
    <ContentSection title={t("list.title")} note={t("list.note", { city: t(`cities:${city.id}`) })}>
      <VisibilityFilter visibleOnly={visibleOnly} />
      {visibleOnly && hiddenCount > 0 && (
        <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("list.hidden", { city: t(`cities:${city.id}`), count: hiddenCount })}
        </p>
      )}
      <div className="mt-6 space-y-8">
        {years.map(({ year, eclipses }) => (
          <div key={year} className="grid grid-cols-1 gap-x-6 sm:grid-cols-[4rem_1fr]">
            <h3 className="py-3 text-xl tabular-nums">{year}</h3>
            <ol className="border-t border-foreground">
              {eclipses.map((eclipse) => (
                <li key={eclipse.slug} className="border-b">
                  <EclipseRow eclipse={eclipse} city={city} />
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}

/** 以連結切換，網址可分享，沒有 JavaScript 也能用 */
function VisibilityFilter({ visibleOnly }: { visibleOnly: boolean }) {
  const { t } = useTranslation("eclipses");
  const [searchParams] = useSearchParams();
  const visibleParams = new URLSearchParams(searchParams);
  visibleParams.delete("visible");
  const allParams = new URLSearchParams(visibleParams);
  allParams.set("visible", "all");

  const options = [
    { label: t("list.showVisible"), params: visibleParams, isCurrent: visibleOnly },
    { label: t("list.showAll"), params: allParams, isCurrent: !visibleOnly },
  ];

  return (
    <div role="group" aria-label={t("list.filterLabel")} className="flex">
      {options.map(({ label, params, isCurrent }) => (
        <Link
          key={label}
          to={{ search: params.toString() }}
          preventScrollReset
          aria-current={isCurrent ? "true" : undefined}
          className="flex h-11 items-center border border-input px-4 outline-none not-first:-ml-px hover:bg-muted focus-visible:z-10 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-current:border-foreground aria-current:bg-foreground aria-current:text-background"
        >
          {label}
        </Link>
      ))}
    </div>
  );
}

function EclipseRow({ eclipse, city }: { eclipse: UpcomingEclipse; city: City }) {
  const { t } = useTranslation("eclipses");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { type, kind, slug, time, visibility, obscuration = 0 } = eclipse;
  const isVisible = visibility !== "none" && visibility !== "faint";

  return (
    <Link
      to={getCityPath(`/eclipses/${slug}`)}
      className={cn(
        "group grid grid-cols-[1.5rem_4.5rem_minmax(0,1fr)_1rem] items-center gap-x-3 py-3 outline-ring focus-visible:outline-2",
        !isVisible && "text-muted-foreground",
      )}
    >
      <EclipseGlyph {...eclipse} className="size-6" />
      <time dateTime={time.toISOString()} className="whitespace-nowrap tabular-nums">
        {formatDate(time, locale, city.timeZone, "short")}
      </time>{" "}
      <span className="grid gap-x-3 wrap-anywhere sm:grid-cols-[6rem_1fr] sm:[&:lang(en)]:grid-cols-1 xl:[&:lang(en)]:grid-cols-[12rem_1fr]">
        <span
          className={cn(
            "underline decoration-transparent underline-offset-4 group-hover:decoration-current first-letter:uppercase",
            isVisible && "font-bold",
          )}
        >
          {type === "solar" ? t(`solar.${kind}`) : t(`lunar.${kind}`)}
        </span>{" "}
        <span>{t(`list.visibility.${visibility}`, { percent: getPercent(obscuration) })}</span>
      </span>
      <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
    </Link>
  );
}
