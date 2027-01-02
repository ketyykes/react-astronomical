import { Button } from "@react-astronomical/ui/components/button";
import { ChevronDown } from "lucide-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import type { City } from "@/lib/cities";
import { formatMonthName } from "@/lib/constellation-format";
import { formatTime } from "@/lib/format-time";
import resources from "@/locales";

import type { ConstellationList } from "../constellation-list.server";
import { useItemText } from "../use-item-text";

interface AtlasListProps {
  list: ConstellationList;
  city: City;
  isTonight: boolean;
}

export interface AtlasControlsProps extends AtlasListProps {
  current: IauConstellationId;
  isPlaying: boolean;
  // 只用來預留高度，不必列出全部的選項
  isSpacer?: boolean;
  onPlay?: () => void;
  onStep?: (step: 1 | -1) => void;
  onPick?: (id: IauConstellationId) => void;
}

/** 播放、前後一個、選單，以及目前星座的名稱、時刻與專頁的連結 */
export function AtlasControls({
  list,
  city,
  isTonight,
  current,
  isPlaying,
  isSpacer = false,
  onPlay,
  onStep,
  onPick,
}: AtlasControlsProps) {
  const { t } = useTranslation("constellations");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const getText = useAtlasText({ list, city, isTonight });
  const name = t(`names.${current}`);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          onClick={() => onStep?.(-1)}
          className="h-11 rounded-sm px-4 text-base"
        >
          {t("atlas.previous")}
        </Button>
        <Button
          variant="outline"
          onClick={() => onStep?.(1)}
          className="h-11 rounded-sm px-4 text-base"
        >
          {t("atlas.next")}
        </Button>
        {/* 兩種文字疊在一起，按下後寬度不變 */}
        <Button
          variant="outline"
          onClick={onPlay}
          className="grid h-11 rounded-sm px-4 text-base *:[grid-area:1/1]"
        >
          <span className={isPlaying ? "invisible" : undefined}>{t("atlas.play")}</span>
          <span className={isPlaying ? undefined : "invisible"}>{t("atlas.pause")}</span>
        </Button>
        <span className="relative max-w-full min-w-[min(16rem,100%)]">
          <select
            value={current}
            onChange={(event) => onPick?.(event.currentTarget.value as IauConstellationId)}
            aria-label={t("atlas.pick")}
            autoComplete="off"
            className="h-11 w-full appearance-none rounded-sm border border-input bg-background pr-10 pl-3 text-base text-foreground outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 [&_optgroup]:bg-background [&_option]:bg-background [&_option]:text-foreground"
          >
            {isSpacer ? (
              <option value={current}>{name}</option>
            ) : (
              <AtlasOptions list={list} city={city} isTonight={isTonight} />
            )}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        </span>
      </div>
      {/* 換星座時按鈕不移動，所以文字放在下面 */}
      <div aria-live={isPlaying ? "off" : "polite"} className="mt-4">
        <p className="text-2xl font-bold text-pretty sm:text-3xl">
          {name}{" "}
          {locale !== "en" && (
            <span lang="la" className="text-base font-normal text-muted-foreground">
              {resources.en.constellations.names[current]}
            </span>
          )}
        </p>
        <div className="mt-1 grid grid-cols-1 leading-relaxed text-pretty tabular-nums *:[grid-area:1/1]">
          {(isSpacer ? getLongest(getIds(list).map(getText)) : [getText(current)]).map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </div>
      <p className="mt-2">
        <Link
          to={getCityPath(`/constellations/${current}`)}
          className="inline-block py-2.5 underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("atlas.link", { name })}
        </Link>
      </p>
    </div>
  );
}

/** 88 個選項。換星座的途中每格都會重新算一次控制項，選項沒有變就不必跟著算 */
const AtlasOptions = memo(function AtlasOptions({ list, city, isTonight }: AtlasListProps) {
  const { t } = useTranslation(["constellations", "cities"]);
  const night = t(isTonight ? "night.tonight" : "night.other");
  const groups = [
    {
      title: t("list.tonight.title", { night }),
      items: list.tonight.flatMap(({ items }) => items),
    },
    { title: t("list.later.title"), items: list.later.flatMap(({ items }) => items) },
    {
      title: t("list.hidden.title", { city: t(`cities:${city.id}`) }),
      items: [...list.partial, ...list.hidden],
    },
  ];

  return groups
    .filter(({ items }) => items.length > 0)
    .map(({ title, items }) => (
      <optgroup key={title} label={title}>
        {items.map(({ id }) => (
          <option key={id} value={id}>
            {t(`names.${id}`)}
          </option>
        ))}
      </optgroup>
    ));
});

/** 星座的順序，和頁面下方的清單相同 */
export function getIds(list: ConstellationList): IauConstellationId[] {
  return [
    ...list.tonight.flatMap(({ items }) => items),
    ...list.later.flatMap(({ items }) => items),
    ...list.partial,
    ...list.hidden,
  ].map(({ id }) => id);
}

/** 星座這一晚什麼時候最高、在哪裡，或是為什麼看不到 */
function useAtlasText({ list, city, isTonight }: AtlasListProps) {
  const { t } = useTranslation(["constellations", "cities"]);
  const { locale } = useLocale();
  const { getPositionText, getHiddenText } = useItemText();
  const night = t(isTonight ? "night.tonight" : "night.other");

  return (id: IauConstellationId): string => {
    const tonight = list.tonight.flatMap(({ items }) => items).find((item) => item.id === id);
    if (tonight) {
      return t("atlas.tonight", {
        night,
        time: formatTime(tonight.bestTime, locale, city.timeZone),
        position: getPositionText(tonight),
      });
    }
    const later = list.later.flatMap(({ items }) => items).find((item) => item.id === id);
    if (later) {
      return t("atlas.later", {
        night,
        month: formatMonthName(later.month, locale),
        position: getPositionText(later),
      });
    }
    const hidden = [...list.partial, ...list.hidden].find((item) => item.id === id)!;
    return t(hidden.star ? "atlas.partial" : "atlas.hidden", {
      city: t(`cities:${city.id}`),
      reason: getHiddenText(hidden),
    });
  };
}

/** 最長的幾句，用來預留高度；中文字的寬度約是英文字母的兩倍 */
function getLongest(texts: string[]): string[] {
  const getWidth = (text: string) =>
    [...text].reduce((sum, letter) => sum + (letter > "~" ? 2 : 1), 0);
  return [...new Set(texts)].sort((a, b) => getWidth(b) - getWidth(a)).slice(0, 3);
}
