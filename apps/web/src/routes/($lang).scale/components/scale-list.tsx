import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { SCALE_OBJECTS } from "@/lib/physics/cosmic-scale";
import {
  formatInlineName,
  formatLength,
  formatLightTime,
  formatRatio,
} from "@/lib/physics/cosmic-scale-format";

/** 由小到大的完整清單；名稱是連結，沒有 JavaScript 時也能換到那一站的靜態圖 */
export function ScaleList({
  index: currentIndex,
  onPick,
}: {
  index: number;
  onPick: (index: number) => void;
}) {
  const { t } = useTranslation("scale");
  const { locale } = useLocale();
  const [searchParams] = useSearchParams();

  function getSearch(id: string): string {
    const next = new URLSearchParams(searchParams);
    next.set("at", id);
    return next.toString();
  }

  function handleClick(event: MouseEvent, index: number) {
    // 以新分頁開啟等操作維持瀏覽器的行為
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    onPick(index);
  }

  return (
    <ContentSection title={t("list.title")} note={t("list.note")}>
      <ol className="border-t border-foreground">
        {SCALE_OBJECTS.map(({ id, meters, source }, index) => {
          const previous = index > 0 ? SCALE_OBJECTS[index - 1] : null;
          return (
            <li key={id} className="border-b py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <Link
                  to={{ search: getSearch(id), hash: "chart" }}
                  onClick={(event) => handleClick(event, index)}
                  aria-current={index === currentIndex ? "true" : undefined}
                  className="text-lg font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2 aria-[current=true]:decoration-primary aria-[current=true]:decoration-2"
                >
                  {t(`objects.${id}.name`)}
                </Link>{" "}
                <span className="text-lg tabular-nums">{formatLength(t, meters, locale)}</span>
              </div>{" "}
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground tabular-nums">
                <span>{t(`objects.${id}.measure`)}</span>{" "}
                {previous && (
                  <span>
                    {t("list.ratio", {
                      name: formatInlineName(t(`objects.${previous.id}.name`), locale),
                      ratio: formatRatio(index, locale),
                    })}
                  </span>
                )}{" "}
                <span>{t("list.light", { time: formatLightTime(t, meters, locale) })}</span>{" "}
                <SourceLink href={source}>
                  {t("list.reference")}
                  <span className="sr-only">{`: ${t(`objects.${id}.name`)}`}</span>
                </SourceLink>
              </p>{" "}
              <p className="mt-2 leading-relaxed text-pretty">{t(`objects.${id}.comparison`)}</p>
            </li>
          );
        })}
      </ol>
    </ContentSection>
  );
}
