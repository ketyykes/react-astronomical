import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import type { City } from "@/lib/cities";
import { formatMonthName, getPeakHeight, OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
import { getDirectionKey } from "@/lib/direction";
import { formatTime } from "@/lib/format-time";

import type {
  ConstellationList,
  HiddenItem,
  LaterItem,
  TonightItem,
} from "../constellation-list.server";
import { findMatches } from "../find-matches";
import { ConstellationRow, StarMarker } from "./constellation-row";

/** 篩選框與分組的星座；沒有 JavaScript 時不顯示篩選框，星座全部列出 */
export function ConstellationBrowser({
  list,
  city,
  isTonight,
}: {
  list: ConstellationList;
  city: City;
  isTonight: boolean;
}) {
  const { t } = useTranslation(["constellations", "common", "cities"]);
  const { locale } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [query, setQuery] = useState("");
  const cityName = t(`cities:${city.id}`);
  const night = t(isTonight ? "night.tonight" : "night.other");

  // hydrate 之前輸入的，以及按上一頁時瀏覽器還原的文字
  useEffect(() => {
    setQuery(inputRef.current!.value);
  }, []);

  const matches = findMatches(query);
  const filter = <Item extends { id: IauConstellationId }>(items: Item[]) =>
    items.filter(({ id }) => matches.has(id));

  function getStatusText(): string {
    const text = query.trim();
    if (!text) {
      return "";
    }
    if (matches.size === 0) {
      return t("list.filter.empty", { query: text });
    }
    return t("list.filter.found", { count: matches.size });
  }

  function getPositionText({ azimuth, altitude }: TonightItem | LaterItem): string {
    return t(altitude >= OVERHEAD_ALTITUDE ? "list.tonight.overhead" : "list.tonight.position", {
      direction: t(`common:directions.${getDirectionKey(azimuth)}`),
      altitude: Math.round(altitude),
    });
  }

  function getSeasonTitle({ season, firstMonth }: ConstellationList["later"][number]): string {
    const months = {
      from: formatMonthName(firstMonth, locale),
      // 冬季由 12 月跨到隔年 2 月
      to: formatMonthName(((firstMonth + 1) % 12) + 1, locale),
    };
    if (!season) {
      return t("list.later.months", months);
    }
    return t("list.later.season", { ...months, season: t(`list.later.seasons.${season}`) });
  }

  function getHiddenText({ star, altitude }: HiddenItem): string {
    if (star) {
      return t(star.count === 1 ? "list.hidden.star" : "list.hidden.stars", {
        star: star.name,
        count: star.count,
      });
    }
    const height = getPeakHeight(altitude);
    if (!height) {
      return t("list.hidden.belowHorizon");
    }
    return t("list.hidden.low", {
      height: t(`heights.${height.key}`, { degrees: height.degrees }),
    });
  }

  const tonightGroups = list.tonight.map(({ period, items }) => ({
    title: t(`list.tonight.${period}`),
    rows: filter<TonightItem>(items).map((item) => (
      <ConstellationRow key={item.id} id={item.id} glyph={item.glyph}>
        <time dateTime={item.bestTime.toISOString()} className="mr-3">
          {formatTime(item.bestTime, locale, city.timeZone)}
        </time>{" "}
        <span className="inline-block first-letter:uppercase">{getPositionText(item)}</span>
      </ConstellationRow>
    )),
  }));
  const laterGroups = list.later.map((group) => ({
    title: getSeasonTitle(group),
    rows: filter<LaterItem>(group.items).map((item) => (
      <ConstellationRow key={item.id} id={item.id} glyph={item.glyph}>
        <span className="mr-3">{formatMonthName(item.month, locale)}</span>{" "}
        <span className="inline-block first-letter:uppercase">{getPositionText(item)}</span>
      </ConstellationRow>
    )),
  }));
  const hiddenGroups = [
    { title: t("list.hidden.partial"), items: list.partial },
    { title: t("list.hidden.none"), items: list.hidden },
  ].map(({ title, items }) => ({
    title,
    rows: filter<HiddenItem>(items).map((item) => (
      <ConstellationRow key={item.id} id={item.id} glyph={item.glyph}>
        <span className="inline-block first-letter:uppercase">{getHiddenText(item)}</span>
      </ConstellationRow>
    )),
  }));

  return (
    <>
      <StarMarker />
      <div data-md-skip className="border-t pt-8 noscript:hidden">
        <label htmlFor={inputId} className="block font-bold">
          {t("list.filter.label")}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          placeholder={t("list.filter.placeholder")}
          // 注音等輸入法組字時，欄位裡還不是要找的字，選好字才篩選
          onChange={(event) => {
            if (!(event.nativeEvent as InputEvent).isComposing) {
              setQuery(event.currentTarget.value);
            }
          }}
          onCompositionEnd={(event) => setQuery(event.currentTarget.value)}
          className="mt-3 h-11 w-full max-w-sm rounded-sm border border-input bg-background px-3 text-base text-foreground outline-ring placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
        />
        <p role="status" className="mt-2 min-h-6 max-w-prose text-pretty">
          {getStatusText()}
        </p>
      </div>
      <ListSection
        title={t("list.tonight.title", { night })}
        note={t("list.tonight.note", { city: cityName, night })}
        groups={tonightGroups}
      />
      <ListSection
        title={t("list.later.title")}
        note={t("list.later.note", { city: cityName, night })}
        groups={laterGroups}
      />
      <ListSection
        title={t("list.hidden.title", { city: cityName })}
        note={t("list.hidden.note", { city: cityName })}
        groups={hiddenGroups}
      />
    </>
  );
}

/** 沒有任何一項的小組與區塊不顯示 */
function ListSection({
  title,
  note,
  groups,
}: {
  title: string;
  note: string;
  groups: { title: string; rows: ReactNode[] }[];
}) {
  const filledGroups = groups.filter(({ rows }) => rows.length > 0);
  if (filledGroups.length === 0) {
    return null;
  }

  return (
    <ContentSection title={title} note={note}>
      <div className="space-y-10">
        {filledGroups.map((group) => (
          <div key={group.title}>
            <h3 className="mb-3 font-bold">{group.title}</h3>
            <ul className="grid gap-x-8 border-t border-foreground sm:grid-cols-2">{group.rows}</ul>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
