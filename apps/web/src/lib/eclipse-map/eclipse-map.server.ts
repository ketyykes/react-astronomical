import type { Locale } from "@/i18n/config";
import { getLocalCircumstances } from "@/lib/eclipse-map/besselian";
import type { EclipseMapData } from "@/lib/eclipse-map/eclipse-map-builder";
import mapData from "@/lib/eclipse-map/eclipse-map-data.json";
import { getLongestPlace, getPathRegions } from "@/lib/eclipse-map/eclipse-regions";
import { createLandPath } from "@/lib/eclipse-map/globe-land";

const maps = new Map((mapData as EclipseMapData[]).map((map) => [map.slug, map]));

/** 某一次日食的路徑資料；月食與找不到時為 null */
export function findEclipseMap(slug: string): EclipseMapData | null {
  return maps.get(slug) ?? null;
}

const NASA_URL = "https://eclipse.gsfc.nasa.gov";
const NASA_KINDS = { total: "T", annular: "A", hybrid: "H", partial: "P" };
const NASA_MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** NASA 這次日食的頁面：全食與環食是路徑表，日偏食是示意圖；2001 至 2050 年都在同一個資料夾 */
function getNasaUrl(slug: string): string {
  const [year, month, day] = slug.slice(-10).split("-");
  const kind = slug.split("-")[0] as keyof typeof NASA_KINDS;
  const name = `SE${year}${NASA_MONTHS[Number(month) - 1]}${day}${NASA_KINDS[kind]}`;
  return kind === "partial"
    ? `${NASA_URL}/SEplot/SEplot2001/${name}.GIF`
    : `${NASA_URL}/SEpath/SEpath2001/${name}path.html`;
}

/** 專頁的地圖需要的資料；月食為 null。中心線與界線的經緯度只供核對，不送到瀏覽器 */
export function getEclipseMapView(slug: string, locale: Locale) {
  const map = findEclipseMap(slug);
  if (!map) {
    return null;
  }
  const { elements, begin, end, center, path, areas } = map;
  const deepest = getLocalCircumstances(elements, center.latitude, center.longitude);
  return {
    elements,
    begin,
    end,
    center,
    path: path && { band: path.band, centerPath: path.centerPath, longest: path.longest },
    areas,
    regions: getPathRegions(slug, locale),
    longestPlace: getLongestPlace(slug, locale),
    // 日偏食遮得最多的比例
    maxObscuration: deepest.kind === "none" ? 0 : deepest.obscuration,
    land: createLandPath(center),
    nasaUrl: getNasaUrl(slug),
  };
}

export type EclipseMapView = NonNullable<ReturnType<typeof getEclipseMapView>>;
