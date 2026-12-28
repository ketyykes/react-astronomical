import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { EclipseEvent, YearEvent } from "@/lib/astronomy/year-events.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDuration, getPercent } from "@/lib/eclipse-format";
import { formatNumber } from "@/lib/format-number";
import { formatTime, getLocalDate } from "@/lib/format-time";

import type { EclipseSummary } from "./year-calendar.server";

/** 天象文字用到的語系檔；eclipses 在最前面，才能沿用 lib/eclipse-format 的函式 */
export const TEXT_NAMESPACES = [
  "eclipses",
  "calendar",
  "events",
  "meteors",
  "planets",
  "common",
  "cities",
] as const;

export type CalendarText = TFunction<typeof TEXT_NAMESPACES>;

export interface TextOptions {
  t: CalendarText;
  locale: Locale;
  city: City;
}

type FullMoonEvent = Extract<YearEvent, { type: "fullMoon" }>;
type ShowerEvent = Extract<YearEvent, { type: "meteorShower" }>;
type ConjunctionEvent = Extract<YearEvent, { type: "conjunction" }>;
type ElongationEvent = Extract<YearEvent, { type: "elongation" }>;
type OppositionEvent = Extract<YearEvent, { type: "opposition" }>;

// 幾點以前算前一夜的延續
const EARLY_HOUR = 6;

function isEarly(date: Date, { locale, city }: TextOptions): boolean {
  return Number(formatTime(date, locale, city.timeZone).slice(0, 2)) < EARLY_HOUR;
}

function isNextDay(date: Date, event: YearEvent, { city }: TextOptions): boolean {
  return getLocalDate(date, city.timeZone) !== event.date;
}

/** 當地時刻；已過午夜、不在天象列出的那一天時註明是隔天 */
function getMoment(date: Date, event: YearEvent, options: TextOptions): string {
  const time = formatTime(date, options.locale, options.city.timeZone);
  return isNextDay(date, event, options) ? options.t("calendar:nextDay", { time }) : time;
}

/** 從 begin 開始的觀賞時段 */
function getPeriod(end: Date, event: YearEvent, options: TextOptions): string {
  const { t, locale, city } = options;
  const values = {
    begin: formatTime(event.begin, locale, city.timeZone),
    end: formatTime(end, locale, city.timeZone),
  };
  if (isNextDay(end, event, options)) {
    return t("calendar:period.overnight", values);
  }
  return t(`calendar:period.${isEarly(event.begin, options) ? "early" : "evening"}`, values);
}

function getCityNames({ elsewhere }: EclipseEvent, { t, locale }: TextOptions): string {
  return new Intl.ListFormat(locale).format(elsewhere.map((id) => t(`cities:${id}`)));
}

/** 距離取到百公里，顯示的數字才不會比計算更精確 */
function formatDistance({ distanceKm }: FullMoonEvent, locale: Locale): string {
  return formatNumber(Math.round(distanceKm / 100) * 100, locale);
}

function getEclipseDetails(event: EclipseEvent, options: TextOptions): string {
  const { t, city } = options;
  const { local, elsewhere, region } = event;
  const cityName = t(`cities:${city.id}`);

  if (!local) {
    if (elsewhere.length === 0 && !region) {
      return t("calendar:details.eclipsePolar", { city: cityName });
    }
    const text =
      elsewhere.length > 0
        ? t("calendar:details.eclipseElsewhere", {
            city: cityName,
            cities: getCityNames(event, options),
          })
        : t("calendar:details.eclipseHidden", { city: cityName });
    return region ? t("calendar:details.greatest", { text, region }) : text;
  }

  const values = {
    city: cityName,
    time: getMoment(local.time, event, options),
    period: getPeriod(local.end, event, options),
    percent: getPercent(local.obscuration),
  };
  if (local.type === "solar") {
    if (local.kind === "partial") {
      return t("calendar:details.solarPartial", values);
    }
    return t(
      `calendar:details.${local.kind === "annular" ? "solarAnnular" : "solarTotal"}`,
      values,
    );
  }
  if (local.isTotalityHidden) {
    return t("calendar:details.lunarTotalityHidden", values);
  }
  if (local.kind === "total") {
    return t("calendar:details.lunarTotal", values);
  }
  return t(
    `calendar:details.${local.kind === "partial" ? "lunarPartial" : "lunarPenumbral"}`,
    values,
  );
}

function getShowerDetails(event: ShowerEvent, options: TextOptions): string {
  const { t } = options;
  const { best, isRadiantNeverUp } = event;
  if (!best) {
    return t(isRadiantNeverUp ? "meteors:list.belowHorizon" : "meteors:list.lowRate");
  }
  return t("calendar:details.meteorShower", {
    period: getPeriod(best.to, event, options),
    rate: best.rate,
    moon: getMoonText(best.interference, t),
  });
}

// 月光影響為 none 時，月亮可能仍在天上，因此只說最適合看的時段不受影響
function getMoonText(interference: "none" | "mild" | "severe", t: CalendarText): string {
  return t(`meteors:moon.${interference === "none" ? "outsideWindow" : interference}`);
}

function getFullMoonView(event: FullMoonEvent, options: TextOptions): string {
  const { t, locale, city } = options;
  return t(`calendar:details.${isEarly(event.begin, options) ? "fullMoonEarly" : "fullMoon"}`, {
    time: formatTime(event.begin, locale, city.timeZone),
  });
}

function getFullMoonDetails(event: FullMoonEvent, options: TextOptions): string {
  const { t, locale } = options;
  const text = getFullMoonView(event, options);
  if (event.widerPercent === null) {
    return text;
  }
  return t("calendar:details.largestFullMoon", {
    text,
    year: event.date.slice(0, 4),
    distance: formatDistance(event, locale),
  });
}

function getOppositionDetails(event: OppositionEvent, options: TextOptions): string {
  const { t, city } = options;
  const { view, planet } = event;
  if (!view.isVisible) {
    return t(`calendar:details.planetHidden.${view.reason}`, { city: t(`cities:${city.id}`) });
  }
  const period = getPeriod(view.end, event, options);
  if (view.equipment === "binoculars") {
    return t("calendar:details.binocularsOpposition", { period });
  }
  return t(`calendar:details.${planet === "mars" ? "marsOpposition" : "opposition"}`, { period });
}

/** 相合或大距在黃昏或黎明往哪裡看；看不到時說明原因 */
function getTwilightText(
  { view }: ConjunctionEvent | ElongationEvent,
  { t, locale, city }: TextOptions,
): string {
  if (!view.isVisible) {
    return t(`calendar:details.planetHidden.${view.reason}`, { city: t(`cities:${city.id}`) });
  }
  return t(`calendar:details.${view.isMorning ? "lookMorning" : "lookEvening"}`, {
    time: formatTime(view.bestTime, locale, city.timeZone),
    direction: t(`common:directions.${getDirectionKey(view.azimuth)}`),
  });
}

function getTwilightDetails(
  event: ConjunctionEvent | ElongationEvent,
  options: TextOptions,
): string {
  const look = getTwilightText(event, options);
  if (!event.view.isVisible) {
    return look;
  }
  const degrees = formatNumber(
    event.separation,
    options.locale,
    event.type === "conjunction" ? 1 : 0,
  );
  return options.t(`calendar:details.${event.type}`, { look, degrees });
}

/** 開頭的兩句：這一年有幾次日食與月食、所選城市看得到幾次 */
export function getSummaryTexts(
  year: number,
  { solar, lunar, penumbral, visibleSolar, visibleLunar }: EclipseSummary,
  { t, city }: TextOptions,
): [string, string] {
  const worldValues = {
    year,
    solar: t("calendar:summary.solarCount", { count: solar }),
    lunar: t("calendar:summary.lunarCount", { count: lunar }),
    count: penumbral,
  };
  let world = t("calendar:summary.world.somePenumbral", worldValues);
  if (penumbral === 0) {
    world = t("calendar:summary.world.noPenumbral", worldValues);
  } else if (penumbral === lunar) {
    world = t("calendar:summary.world.allPenumbral", worldValues);
  }

  let cityKey: "both" | "solarOnly" | "lunarOnly" | "none" = "none";
  if (visibleSolar > 0) {
    cityKey = visibleLunar > 0 ? "both" : "solarOnly";
  } else if (visibleLunar > 0) {
    cityKey = "lunarOnly";
  }
  const inCity = t(`calendar:summary.city.${cityKey}`, {
    city: t(`cities:${city.id}`),
    solar: t("calendar:summary.solarCount", { count: visibleSolar }),
    lunar: t("calendar:summary.umbralCount", { count: visibleLunar }),
  });
  return [world, inCity];
}

export function getEventName(event: YearEvent, t: CalendarText): string {
  switch (event.type) {
    case "eclipse": {
      const { eclipse } = event;
      return eclipse.type === "solar"
        ? t(`eclipses:solar.${eclipse.kind}`)
        : t(`eclipses:lunar.${eclipse.kind}`);
    }
    case "meteorShower":
      return t("events:upcoming.meteorShower", { name: t(`meteors:names.${event.shower}`) });
    case "fullMoon":
      return t("events:fullMoon");
    case "opposition":
      return t("events:opposition", { planet: t(`planets:names.${event.planet}`) });
    case "conjunction":
      return t("events:conjunction", {
        first: t(`planets:names.${event.planets[0]}`),
        second: t(`planets:names.${event.planets[1]}`),
      });
    case "elongation":
      return t(`planets:events.names.elongation.${event.direction}`, {
        planet: t(`planets:names.${event.planet}`),
      });
    case "season":
      return t(`calendar:seasons.${event.season}`);
  }
}

/** 清單每一項的一行說明：幾點看得到，看不到時說明原因 */
export function getEventDetails(event: YearEvent, options: TextOptions): string {
  const { t, locale, city } = options;

  switch (event.type) {
    case "eclipse":
      return getEclipseDetails(event, options);
    case "meteorShower":
      return getShowerDetails(event, options);
    case "fullMoon":
      return getFullMoonDetails(event, options);
    case "opposition":
      return getOppositionDetails(event, options);
    case "conjunction":
    case "elongation":
      return getTwilightDetails(event, options);
    case "season":
      return t(`calendar:details.season.${city.latitude < 0 ? "south" : "north"}.${event.season}`, {
        time: formatTime(event.begin, locale, city.timeZone),
        city: t(`cities:${city.id}`),
      });
  }
}

function getSolarHighlight(event: EclipseEvent, options: TextOptions): string {
  const { t, locale, city } = options;
  const { local, elsewhere, region, durationSeconds, eclipse } = event;
  const cityName = t(`cities:${city.id}`);

  let where: string;
  if (local) {
    const values = {
      city: cityName,
      time: getMoment(local.time, event, options),
      percent: getPercent(local.obscuration),
    };
    if (local.kind === "partial") {
      where = t("calendar:highlights.solarPartial", values);
    } else {
      const key = local.kind === "annular" ? "solarAnnular" : "solarTotal";
      where = t(`calendar:highlights.${key}`, values);
    }
  } else if (elsewhere.length > 0) {
    where = t("calendar:highlights.solarElsewhere", {
      city: cityName,
      cities: getCityNames(event, options),
    });
  } else {
    where = t("calendar:highlights.solarHidden", { city: cityName });
  }
  if (!region || !durationSeconds) {
    return where;
  }

  const greatest = t(
    `calendar:highlights.${eclipse.kind === "annular" ? "annularAt" : "totalAt"}`,
    {
      region,
      duration: formatDuration(t, "solar", durationSeconds),
    },
  );
  // 英文句子之間需要空格，中文不用
  return [where, greatest].join(locale === "en" ? " " : "");
}

/** 重點的說明：為什麼值得看、什麼時候看 */
export function getHighlightText(event: YearEvent, options: TextOptions): string {
  const { t, locale } = options;

  if (event.type === "eclipse") {
    const { local } = event;
    if (local?.type !== "lunar") {
      return getSolarHighlight(event, options);
    }
    const values = {
      period: getPeriod(local.end, event, options),
      time: getMoment(local.time, event, options),
      percent: getPercent(local.obscuration),
    };
    if (local.isTotalityHidden) {
      return t("calendar:highlights.lunarTotalityHidden", values);
    }
    return t(
      `calendar:highlights.${local.kind === "total" ? "lunarTotal" : "lunarPartial"}`,
      values,
    );
  }
  if (event.type === "meteorShower" && event.best) {
    return t("calendar:highlights.meteorShower", {
      period: getPeriod(event.best.to, event, options),
      rate: event.best.rate,
      moon: getMoonText(event.best.interference, t),
    });
  }
  if (event.type === "opposition" && event.view.isVisible) {
    return t("calendar:highlights.mars", { period: getPeriod(event.view.end, event, options) });
  }
  if (event.type === "fullMoon") {
    return t("calendar:highlights.fullMoon", {
      year: event.date.slice(0, 4),
      distance: formatDistance(event, locale),
      percent: event.widerPercent,
      view: getFullMoonView(event, options),
    });
  }
  if (event.type === "conjunction") {
    return t("calendar:highlights.conjunction", {
      degrees: formatNumber(event.separation, locale, 1),
      look: getTwilightText(event, options),
    });
  }
  return getEventDetails(event, options);
}
