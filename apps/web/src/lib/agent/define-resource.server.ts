import z from "zod";

import { DEFAULT_LOCALE, localizePath, SUPPORTED_LOCALES, type Locale } from "@/i18n/config";
import type { LunarDate } from "@/lib/astronomy/lunar-calendar";
import { MOON_SIDES } from "@/lib/astronomy/moon-neighbors.server";
import { RETRY_COOLDOWN_MS } from "@/lib/cached-source";
import { CITIES, type City, resolveCity } from "@/lib/cities";
import { toLocalIso } from "@/lib/format-time";
import resources from "@/locales/all.server";

/** API、OpenAPI 與 MCP 共用的說明文字 */
export const DATA_SCOPE =
  "astronomy data for observers in selected cities: tonight's sky, the sky at any time, eclipses, meteor showers, the Moon on any date, every full moon of a year, sunrise and sunset on any date, when the Sun can be seen from popular sunrise and sunset spots in Taiwan, the planets, space station passes, rocket launches, deep space probes, Mars, events in space history by month and day, the sky, planet ages and star for a birthday, planet positions around the Sun on any date, asteroids passing close to Earth, exoplanets, landing sites on the Moon and Mars, the 88 constellations, and when the Milky Way is visible, plus a cloud forecast that rates the next three nights for stargazing and an aurora forecast for popular aurora destinations";
export const CALCULATION_FAILED_MESSAGE =
  "Something went wrong while computing the data. Try again later.";
/** 外部來源失敗後會冷卻一段時間，提早重試也拿不到資料 */
export const SOURCE_RETRY_SECONDS = RETRY_COOLDOWN_MS / 1000;

export const SOURCE_UNAVAILABLE_MESSAGE = `The external data source is temporarily unavailable. This does not mean there are no events. Try again in ${SOURCE_RETRY_SECONDS / 60} minutes.`;

/** 加上這個來源的直接查詢方式，讓代理知道下一步 */
export function getSourceUnavailableMessage({ queryHint }: AgentResource): string {
  return queryHint ? `${SOURCE_UNAVAILABLE_MESSAGE} ${queryHint}` : SOURCE_UNAVAILABLE_MESSAGE;
}

export interface Source {
  name: string;
  url: string;
}

/**
 * 公開資料的定義，API、OpenAPI 與 MCP 工具都由此產生。
 * 標題、說明與欄位描述供程式與代理閱讀，一律使用英文，不放語系檔。
 */
export interface AgentResource<
  Input extends z.ZodObject = z.ZodObject,
  Output extends z.ZodObject = z.ZodObject,
> {
  // API 路徑的代稱，例如 /api/v1/tonight
  slug: string;
  toolName: string;
  title: string;
  description: string;
  input: Input;
  // 有必填參數時的範例值，文件用來組成可直接開啟的網址
  example?: Record<string, string>;
  output: Output;
  // 對應網頁的路徑，不含語系前綴
  path: string;
  // 輸入只選取一項、而且該項有自己的網頁或錨點時，回傳那一頁的路徑
  getDetailPath?(input: z.output<Input>): string | undefined;
  sources: Source[];
  // 依輸入只用到其中一部分來源時，回傳實際用到的
  getSources?(input: z.output<Input>): Source[];
  // 外部來源沒有資料時，呼叫者可以怎麼直接查詢來源，含網址
  queryHint?: string;
  // 外部來源沒有任何資料時回傳 null。以方法宣告，不同輸入的資源才能放進同一個陣列
  load(input: z.output<Input>): z.input<Output> | null | Promise<z.input<Output> | null>;
}

/** 讓 load 的參數與回傳值依輸入、輸出結構檢查型別 */
export function defineResource<Input extends z.ZodObject, Output extends z.ZodObject>(
  resource: AgentResource<Input, Output>,
) {
  return resource;
}

const DEFAULT_CITY = CITIES[0].id;

/** 資料中的時刻，附有時差 */
export const timeSchema = z.iso.datetime({ offset: true });

/** 除了以 place 選地點的極光，每個資源都接受的參數；不認得的參數視為錯誤，避免默默回傳預設城市的資料 */
export const commonInput = z.strictObject({
  city: z
    .enum(CITIES.map(({ id }) => id))
    .default(DEFAULT_CITY)
    .describe(
      "Observing city. Local visibility and times are computed for it; launches, probes, mars, asteroids, exoplanets, landing sites and history list the same things for every city, but their times are still given in local time for it, so always pass the city the user cares about.",
    ),
  lang: z
    .enum(SUPPORTED_LOCALES)
    .default(DEFAULT_LOCALE)
    .describe("Language of the name fields and of the linked web page."),
});

export const citySchema = z.object({
  id: z.string(),
  name: z.string(),
  timeZone: z.string().describe("IANA time zone; times are already given in it"),
  latitude: z.number(),
  longitude: z.number(),
});

export const constellationSchema = z.object({
  id: z.string().describe("IAU abbreviation in lowercase"),
  name: z.string(),
});

export const moonSideSchema = z
  .enum(MOON_SIDES)
  .describe(
    "Direction from the Moon as seen at that time, with the horizon level; null when the Moon hides it",
  );

export const moonPhaseSchema = z.enum([
  "new",
  "waxingCrescent",
  "firstQuarter",
  "waxingGibbous",
  "full",
  "waningGibbous",
  "lastQuarter",
  "waningCrescent",
]);

/** 農曆日期，每個城市都用同一份農曆 */
export const lunarDateSchema = z
  .object({
    month: z.number(),
    day: z.number(),
    isLeapMonth: z.boolean(),
  })
  .describe("Date in the Chinese lunar calendar");

export const lunarFestivalSchema = z
  .enum(["newYearEve", "newYear", "lantern", "midAutumn"])
  .nullable()
  .describe(
    "Lunar New Year's Eve, Lunar New Year, Lantern Festival or Mid-Autumn Festival on this date",
  );

export function getLunarDateInfo({
  month,
  day,
  isLeap,
}: LunarDate): z.input<typeof lunarDateSchema> {
  return { month, day, isLeapMonth: isLeap };
}

export const ASTRONOMY_ENGINE: Source = {
  name: "Astronomy Engine",
  url: "https://github.com/cosinekitty/astronomy",
};

export const LUNAR_CALENDAR: Source = {
  name: "Hong Kong Observatory: Gregorian-Lunar calendar conversion table",
  url: "https://www.hko.gov.hk/en/gts/time/conversion.htm",
};

export const HYG_CATALOG: Source = {
  name: "HYG 4.1 star catalog (CC BY-SA 4.0)",
  url: "https://github.com/astronexus/HYG-Database",
};

export const IMO_CALENDAR: Source = {
  name: "IMO 2027 Meteor Shower Calendar",
  url: "https://www.imo.net/files/meteor-shower/cal2027.pdf",
};

export function getCityInfo(city: City, lang: Locale): z.input<typeof citySchema> {
  return { ...city, name: resources[lang].cities[city.id] };
}

/** 時刻轉為 ISO 8601，loadResource 會再換成城市的當地時間；當晚沒有發生的維持 null */
export function toIso(date: Date | null): string | null {
  return date?.toISOString() ?? null;
}

export function round(value: number, digits = 0): number {
  return Number(value.toFixed(digits));
}

/** 對應網頁的絕對網址；城市不是預設值，或有指定月份、日期或時刻時一併帶上，網頁才會顯示相同的資料 */
function getPageUrl(path: string, input: Record<string, unknown>, origin: string): string {
  const { city, lang } = commonInput.strip().parse(input);
  const url = new URL(localizePath(path, lang), origin);
  if (city !== DEFAULT_CITY) {
    url.searchParams.set("city", city);
  }
  for (const name of ["month", "date", "time"]) {
    // 太空史的日期只有月日，網頁以錨點而不是參數指定
    if (typeof input[name] === "string" && /^(\d{4}-|\d\d:)/.test(input[name])) {
      url.searchParams.set(name, input[name]);
    }
  }
  return url.href;
}

/** 引用資訊的結構，需與 loadResource 回傳的 meta 一致 */
export const metaSchema = z.object({
  generatedAt: z.iso.datetime(),
  url: z.url().describe("Web page showing the same data; cite it when using the data"),
  sources: z
    .array(z.object({ name: z.string(), url: z.url() }))
    .describe("Where the data comes from"),
});

/** 供 z.toJSONSchema 的 override 使用：format 已足以說明格式，冗長的正規表示式只會讓文件變大 */
export function omitFormatPattern({ jsonSchema }: { jsonSchema: z.core.JSONSchema.BaseSchema }) {
  if (jsonSchema.format) {
    delete jsonSchema.pattern;
  }
}

const UTC_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** 把資料裡以 Z 結尾的時刻都改為當地時間；要維持世界時的時刻由資源以 +00:00 結尾輸出 */
function localizeTimes(value: unknown, timeZone: string): unknown {
  if (typeof value === "string") {
    return UTC_TIME.test(value) ? toLocalIso(new Date(value), timeZone) : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => localizeTimes(item, timeZone));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, localizeTimes(item, timeZone)]),
    );
  }
  return value;
}

/** 取得資料並附上引用資訊；input 需先通過 resource.input 驗證，外部來源沒有資料時為 null */
export async function loadResource(
  resource: AgentResource,
  input: Record<string, unknown>,
  origin: string,
) {
  const data = await resource.load(input);
  if (!data) {
    return null;
  }
  const { timeZone } = resolveCity(commonInput.strip().parse(input).city);
  return {
    data: localizeTimes(data, timeZone) as typeof data,
    meta: {
      generatedAt: new Date().toISOString(),
      url: getPageUrl(resource.getDetailPath?.(input) ?? resource.path, input, origin),
      sources: resource.getSources?.(input) ?? resource.sources,
    },
  };
}
