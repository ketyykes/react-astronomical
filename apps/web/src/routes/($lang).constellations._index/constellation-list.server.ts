import type { Locale } from "@/i18n/config";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import {
  type Constellation,
  type ConstellationPosition,
  CONSTELLATIONS,
  type ConstellationVisibility,
  getConstellation,
  getConstellationVisibilities,
  getHighestPosition,
} from "@/lib/astronomy/constellations.server";
import type { TonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { getNightStart } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { isCrossingMeridian } from "@/lib/constellation-format";
import { getLocalDate } from "@/lib/format-time";
import { getStarName } from "@/locales/star-names.server";

import { getGlyphs } from "./constellation-glyphs.server";

type OutlookPeriod = Pick<TonightOutlook, "stage" | "verdict" | "window">;
type Season = "spring" | "summer" | "autumn" | "winter";
type NightPeriod = "dusk" | "evening" | "late" | "dawn";

interface ListItem {
  id: IauConstellationId;
  // 連線小圖的路徑
  glyph: string;
}
export type TonightItem = ListItem & ConstellationPosition & { bestTime: Date };
export type LaterItem = ListItem & ConstellationPosition & { month: number };
export interface HiddenItem extends ListItem {
  // 中心一年中最高的仰角
  altitude: number;
  // 看得到的恆星中最亮的一顆與總數；整個看不到時為 null
  star: { name: string; count: number } | null;
}

export interface Highlight extends ConstellationPosition {
  id: IauConstellationId;
  bestTime: Date;
}

/** 推薦的依據：現在、雲最少的時段，或整晚 */
export type HighlightPeriod = "now" | "window" | "night";

// 形狀明顯、亮星多，不熟星座的人也認得出來的；越前面越容易認
const EASY_IDS: IauConstellationId[] = [
  "ori",
  "uma",
  "sco",
  "cas",
  "cru",
  "cyg",
  "leo",
  "peg",
  "sgr",
  "tau",
  "gem",
  "cma",
  "lyr",
  "aql",
  "cen",
  "vir",
];
const HIGHLIGHT_COUNT = 3;
// 太低時容易被房子擋住，不算容易認
const HIGHLIGHT_ALTITUDE = 25;
// 觀測夜從正午起算，13 小時為凌晨 1 點
const EARLY_HOURS = 13;
const HOUR = 3_600_000;

const PERIODS: NightPeriod[] = ["dusk", "evening", "late", "dawn"];

// 每一季的第一個月，與該季在北半球、南半球的名稱
const SEASONS: { firstMonth: number; north: Season; south: Season }[] = [
  { firstMonth: 3, north: "spring", south: "autumn" },
  { firstMonth: 6, north: "summer", south: "winter" },
  { firstMonth: 9, north: "autumn", south: "spring" },
  { firstMonth: 12, north: "winter", south: "summer" },
];
// 緯度低於此值（度）的地方四季不明顯，只列月份
const EQUATORIAL_LATITUDE = 10;

// 整夜都在下降的在天黑時最高，整夜都在上升的在天亮前最高，其餘在經過正北或正南時最高
function getPeriod({ bestTime, azimuth }: TonightItem, nightStart: Date, city: City): NightPeriod {
  if (!isCrossingMeridian(azimuth)) {
    return azimuth > 180 ? "dusk" : "dawn";
  }
  const isBeforeMidnight =
    getLocalDate(bestTime, city.timeZone) === getLocalDate(nightStart, city.timeZone);
  return isBeforeMidnight ? "evening" : "late";
}

function getTonightGroups(items: TonightItem[], nightStart: Date, city: City) {
  const sorted = [...items].sort((a, b) => a.bestTime.getTime() - b.bestTime.getTime());
  return PERIODS.map((period) => ({
    period,
    items: sorted.filter((item) => getPeriod(item, nightStart, city) === period),
  })).filter((group) => group.items.length > 0);
}

// 由接下來最先輪到的季節開始
function getLaterGroups(items: LaterItem[], currentMonth: number, { latitude }: City) {
  const getWait = (month: number) => (month - currentMonth + 11) % 12;
  const sorted = [...items].sort((a, b) => getWait(a.month) - getWait(b.month));

  function getSeason({ north, south }: (typeof SEASONS)[number]): Season | null {
    if (Math.abs(latitude) < EQUATORIAL_LATITUDE) {
      return null;
    }
    return latitude > 0 ? north : south;
  }

  return SEASONS.map((season) => ({
    season: getSeason(season),
    firstMonth: season.firstMonth,
    items: sorted.filter(({ month }) => (month - season.firstMonth + 12) % 12 < 3),
  }))
    .filter((group) => group.items.length > 0)
    .sort((a, b) => getWait(a.items[0].month) - getWait(b.items[0].month));
}

// 天色夠暗後看現在，但多半看不到時改看之後雲最少的時段；沒有建議的時段時看整晚
function getHighlightPeriod({ stage, verdict, window }: OutlookPeriod): HighlightPeriod {
  if (stage === "during" && !(verdict === "cloudy" && window)) return "now";
  return window ? "window" : "night";
}

function getHighlights(
  items: TonightItem[],
  nightStart: Date,
  now: Date,
  city: City,
  outlook: OutlookPeriod,
): Highlight[] {
  const isNow = getHighlightPeriod(outlook) === "now";
  const period = isNow ? { start: now, end: now } : outlook.window;
  const easyItems = EASY_IDS.flatMap((id): Highlight[] => {
    const item = items.find((candidate) => candidate.id === id);
    if (!item) return [];
    const best = period ? getHighestPosition(getConstellation(id)!, period, city) : item;
    const { bestTime, altitude, azimuth } = best;
    return altitude >= HIGHLIGHT_ALTITUDE ? [{ id, bestTime, altitude, azimuth }] : [];
  });

  // 優先挑半夜之前最高的，不夠時才用後半夜的
  const isEarly = ({ bestTime }: Highlight) =>
    bestTime.getTime() - nightStart.getTime() <= EARLY_HOURS * HOUR;
  return [...easyItems.filter(isEarly), ...easyItems.filter((item) => !isEarly(item))].slice(
    0,
    HIGHLIGHT_COUNT,
  );
}

function getVisibleStar(
  { id, stars }: Constellation,
  { status, visibleStarIds }: ConstellationVisibility,
  locale: Locale,
): HiddenItem["star"] {
  const star = stars.find((item) => item.id === visibleStarIds[0]);
  if (status !== "partial" || !star) {
    return null;
  }
  return { name: getStarName(star, id, locale), count: visibleStarIds.length };
}

/** 全部 88 個星座，依所選城市分成今晚在天上、其他季節看得到、只看得到一部分與看不到 */
export function getConstellationList(
  now: Date,
  city: City,
  locale: Locale,
  outlook: OutlookPeriod,
) {
  const glyphs = getGlyphs();
  const nightStart = getNightStart(now, city);
  const currentMonth = Number(getLocalDate(now, city.timeZone).slice(5, 7));
  const tonight: TonightItem[] = [];
  const later: LaterItem[] = [];
  const outOfReach: HiddenItem[] = [];

  for (const [index, visibility] of getConstellationVisibilities(now, city).entries()) {
    const { id, status, culmination, bestMonth } = visibility;
    const item = { id, glyph: glyphs.get(id)! };
    if (status !== "visible") {
      outOfReach.push({
        ...item,
        altitude: culmination.altitude,
        star: getVisibleStar(CONSTELLATIONS[index], visibility, locale),
      });
    } else if (visibility.tonight) {
      tonight.push({ ...item, ...visibility.tonight });
    } else {
      later.push({ ...item, ...culmination, month: bestMonth! });
    }
  }

  // 由升得較高的開始
  outOfReach.sort((a, b) => b.altitude - a.altitude);
  return {
    nightStart,
    tonightCount: tonight.length,
    highlightPeriod: getHighlightPeriod(outlook),
    highlights: getHighlights(tonight, nightStart, now, city, outlook),
    tonight: getTonightGroups(tonight, nightStart, city),
    later: getLaterGroups(later, currentMonth, city),
    partial: outOfReach.filter(({ star }) => star),
    hidden: outOfReach.filter(({ star }) => !star),
  };
}

export type ConstellationList = ReturnType<typeof getConstellationList>;
