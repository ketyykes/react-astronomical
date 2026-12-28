import { cn } from "@react-astronomical/ui/lib/utils";
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";
import { formatNumber } from "@/lib/format-number";

import { getDisplayName } from "../exoplanet-text";
import { createSearchEntries, searchPlanets } from "../search-planets";
import type { LoadStatus } from "../use-all-exoplanets";

// 符合的太多時只列出前面的，再多打幾個字就會變少
const MAX_OPTIONS = 50;

/** 以名稱搜尋行星，中文、英文與資料庫的原名都找得到 */
export function PlanetSearch({
  planets,
  status,
  onFocus,
  onSelect,
}: {
  planets: Exoplanet[];
  status: LoadStatus;
  onFocus: () => void;
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const entries = useMemo(() => createSearchEntries(planets), [planets]);
  const results = useMemo(() => searchPlanets(entries, query), [entries, query]);
  const options = results.slice(0, MAX_OPTIONS);
  const hasQuery = isOpen && query.trim() !== "";
  const isExpanded = hasQuery && results.length > 0;

  useEffect(() => {
    if (isExpanded) {
      listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [isExpanded, activeIndex]);

  function open() {
    setIsOpen(true);
    setActiveIndex(0);
  }

  function choose(planet: Exoplanet) {
    onSelect(planet.id);
    setQuery("");
    setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent) {
    // 輸入法選字時的 Enter 與方向鍵不處理
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "Escape") {
      setQuery("");
      setIsOpen(false);
      return;
    }
    if (!isExpanded) {
      if (event.key === "ArrowDown" && query !== "") {
        event.preventDefault();
        open();
      }
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      choose(options[activeIndex]);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((activeIndex + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((activeIndex - 1 + options.length) % options.length);
    }
  }

  function getStatus(): string {
    if (!hasQuery) {
      return "";
    }
    if (results.length > MAX_OPTIONS) {
      return t("search.limited", {
        total: formatNumber(results.length, locale),
        limit: MAX_OPTIONS,
      });
    }
    if (results.length > 0) {
      return t("search.results", { count: results.length });
    }
    if (status === "ready") {
      return t("search.none");
    }
    return t(status === "failed" ? "search.failed" : "chart.loading");
  }

  return (
    <div data-md-skip className="relative noscript:hidden">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {t("search.label")}
      </label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={isExpanded}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={isExpanded ? `${id}-${activeIndex}` : undefined}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder={t("search.placeholder")}
        value={query}
        onFocus={onFocus}
        onChange={(event) => {
          setQuery(event.currentTarget.value);
          open();
        }}
        onClick={() => {
          if (!isOpen) {
            open();
          }
        }}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKeyDown}
        className="mt-1.5 block h-11 w-full rounded-sm border border-input bg-background px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
      />
      <div
        className={cn(
          "absolute inset-x-0 top-full z-20 mt-1 border border-foreground bg-background",
          !hasQuery && "sr-only",
        )}
      >
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={t("search.label")}
          className="max-h-72 overflow-y-auto"
        >
          {isExpanded &&
            options.map((planet, index) => (
              <li
                key={planet.id}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                // 避免輸入框先失去焦點而關閉清單
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(planet)}
                className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 px-3 hover:bg-secondary aria-selected:bg-secondary aria-selected:font-bold"
              >
                {getDisplayName(planet.name, locale)}
              </li>
            ))}
        </ul>
        <p
          role="status"
          className={cn("px-3 py-2 text-sm text-muted-foreground", isExpanded && "border-t")}
        >
          {getStatus()}
        </p>
      </div>
    </div>
  );
}
