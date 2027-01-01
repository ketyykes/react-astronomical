import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import type { AuroraForecast } from "@/lib/aurora/aurora-forecast.server";
import { parseAuroraMap } from "@/lib/aurora/aurora-map.server";
import { getPlaceClimate, STORM_DAYS } from "@/lib/aurora/climate.server";
import { getCurrentKp, getPeakKp, type KpPeriod } from "@/lib/aurora/kp-forecast.server";
import { getAuroraNights } from "@/lib/aurora/nights.server";
import { parseOutlook } from "@/lib/aurora/outlook.server";
import { AURORA_PLACES, type AuroraPlaceId, resolveAuroraPlace } from "@/lib/aurora/places";
import { getStormScale } from "@/lib/aurora/space-weather.server";
import { CITIES } from "@/lib/cities";
import type { WeatherForecast } from "@/lib/weather.server";
import resources from "@/locales/all.server";

import { createAuroraMap, createOutlook } from "../../../e2e/fixtures/aurora-sources";
import { formatMonthPart } from "./aurora-format";
import { getLocalNights } from "./local-nights.server";
import Aurora from "./route";

const HOUR = 3_600_000;
const NOW = new Date("2026-12-28T07:00:00Z");

/** 從 now 所在的時段開始，每 3 小時一筆 */
function createPeriods(values: number[], start = "2026-12-28T06:00:00Z"): KpPeriod[] {
  return values.map((kp, index) => ({
    start: new Date(Date.parse(start) + index * 3 * HOUR),
    end: new Date(Date.parse(start) + (index + 1) * 3 * HOUR),
    kp,
    status: "predicted",
    stormScale: getStormScale(kp),
  }));
}

function render({
  now = NOW,
  placeId = "yellowknife",
  locale = "zh-TW",
  periods = createPeriods([2, 3]),
  nowcast = null,
  warnings = [],
  clouds = [10],
  weatherHours = 60,
  map = null,
  outlook = null,
}: {
  now?: Date;
  placeId?: AuroraPlaceId;
  locale?: Locale;
  periods?: KpPeriod[] | null;
  nowcast?: AuroraForecast["nowcast"];
  warnings?: AuroraForecast["warnings"];
  // 從現在起依序重複的逐時雲量；null 代表取不到
  clouds?: number[] | null;
  // 逐時的雲量預報有幾小時
  weatherHours?: number;
  map?: AuroraForecast["map"];
  outlook?: AuroraForecast["outlook"];
}): string {
  const place = resolveAuroraPlace(placeId);
  const weather = clouds && createWeather(now, clouds, weatherHours);
  const nights = getAuroraNights(now, place, periods, {
    nowcast,
    warnings: warnings ?? [],
    weather,
  });
  const loaderData = {
    place,
    hemisphere: "north",
    now,
    kp: periods && {
      updatedAt: now,
      periods,
      current: getCurrentKp(periods, now),
      peak: getPeakKp(periods, now, periods.at(-1)!.end),
    },
    nowcast,
    warnings,
    map: map && { ...map, areas: map.areas.north, coastline: "", darkArea: "" },
    outlook,
    weatherUpdatedAt: weather?.updatedAt ?? null,
    local: getLocalNights({ nights, map }, place, now),
    skyTime: now,
    climate: getPlaceClimate(placeId),
    climates: Object.fromEntries(AURORA_PLACES.map(({ id }) => [id, getPlaceClimate(id)])),
    stormYears: STORM_DAYS.years,
  };
  const i18n = i18next.createInstance();
  void i18n
    .use(initReactI18next)
    .init({ resources, lng: locale, interpolation: { escapeValue: false }, initAsync: false });

  const path = locale === "en" ? "/en/aurora" : "/aurora";
  const props = { loaderData } as unknown as ComponentProps<typeof Aurora>;
  const router = createMemoryRouter([{ path, element: <Aurora {...props} /> }], {
    initialEntries: [path],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  return html
    .replace(/<svg.*?<\/svg>/gs, "[svg]")
    .replace(/<[^>]+>/g, "|")
    .replaceAll("\u00a0", " ");
}

/** 從 now 所在的整點起，逐時的雲量依序重複 */
function createWeather(now: Date, clouds: number[], hours: number): WeatherForecast {
  const start = Math.floor(now.getTime() / HOUR) * HOUR;
  return {
    updatedAt: now,
    clouds: new Map(
      Array.from({ length: hours }, (_, index) => [
        start + index * HOUR,
        clouds[index % clouds.length],
      ]),
    ),
  };
}

const createNowcast = (kp: number, recent: number): AuroraForecast["nowcast"] => {
  const time = new Date(NOW.getTime() - 2 * 60_000);
  return {
    time,
    kp,
    stormScale: getStormScale(kp),
    peak: { time, kp: recent, stormScale: getStormScale(recent) },
  };
};

const createWarning = (kp: number, from: string, until: string) => ({
  kp,
  stormScale: getStormScale(kp),
  from: new Date(from),
  until: new Date(until),
});

/** 每 3 小時都是同樣的 Kp，涵蓋三晚 */
const createSteadyKp = (kp: number, start?: string) => createPeriods(Array(28).fill(kp), start);

describe("極光頁", () => {
  test("first_screen_answers_tonight", () => {
    // 黃刀鎮當地凌晨 1 點，極光帶在頭頂；雲量 10%，月面還有四分之三以上被照亮
    const good = render({ periods: createSteadyKp(3) });
    expect(good).toContain("黃刀鎮今晚|看得到極光嗎？");
    expect(good).toContain("台灣看不到極光，要到高緯度的地方。");
    expect(good).toMatch(
      /很有機會看到。\|\|當地天已經黑了，到 08:57 為止。整晚的機會差不多：最高 Kp 3，平均雲量 10%。Kp 3 時，極光帶會延伸到黃刀鎮上空。(月亮在天上|部分時間有月亮)，月面被照亮 \d{2}%，可能蓋過比較暗的極光。\|\|Kp 是全球地磁活動的強度，從 0 到 9，愈高愈容易看到極光。/,
    );
    // 平靜時很暗
    expect(render({ periods: createSteadyKp(1) })).toMatch(
      /有機會看到。\|\|.*?最高 Kp 1，平均雲量 10%。Kp 1 時，極光帶會延伸到黃刀鎮上空。不過 Kp 2 以下的極光通常很暗，也不太活動。/,
    );
    // 不在頭頂又很暗
    expect(render({ placeId: "whitehorse", periods: createSteadyKp(0.33) })).toMatch(
      /機會不大。\|\|.*?最高 Kp 0，.*?極光可能出現在北方的天空。不過 Kp 2 以下的極光通常很暗/,
    );
    expect(render({ periods: createSteadyKp(4), clouds: [100] })).toContain(
      "大概會被雲擋住。||當地天已經黑了，到 08:57 為止。整晚都有雲，平均雲量 100%；最高 Kp 4。Kp 4 時，極光帶會延伸到黃刀鎮上空。|",
    );
    const unknownClouds = render({ periods: createSteadyKp(4), clouds: null });
    expect(unknownClouds).toContain("有機會看到。||");
    expect(unknownClouds).toContain(
      "整晚的機會差不多：最高 Kp 4。Kp 4 時，極光帶會延伸到黃刀鎮上空。",
    );
    expect(unknownClouds).toContain("這個結論沒有算進雲，出門前請看當地的天氣預報。");

    // 皇后鎮：Kp 2 時太遠，Kp 5 時很亮才在天邊；太遠時不提雲與月亮
    expect(render({ placeId: "queenstown", periods: createSteadyKp(2) })).toMatch(
      /機會很小。\|\|當地 12月28日晚上，23:0\d 到隔天 04:3\d 天黑。這一晚的預報：最高 Kp 2。Kp 2 時，極光帶的邊緣離皇后鎮大約還有 1000 公里，太遠了。至少要 Kp 4，才可能在南方天邊看到。\|/,
    );
    expect(render({ placeId: "queenstown", periods: createSteadyKp(5) })).toMatch(
      /機會不大。\|\|.*?極光帶的邊緣離皇后鎮大約還有 400 公里，很亮的時候才會出現在南方天邊。/,
    );
    // 以畫面上的整數判斷，才不會寫出「最高 Kp 1…至少要 Kp 1」
    expect(render({ placeId: "banff", periods: createSteadyKp(0.67) })).toMatch(
      /機會很小。\|\|.*?最高 Kp 1。Kp 1 時，.*?太遠了。至少要 Kp 3，/,
    );

    // 永晝
    const summer = render({ now: new Date("2026-06-20T12:00:00Z"), placeId: "tromso" });
    expect(summer).toContain("看不到，整晚天色都不夠暗。||特羅姆瑟要到 9 月初，夜裡才會夠暗。");

    expect(render({ periods: createSteadyKp(3), locale: "en" })).toMatch(
      /There is a good chance\.\|\|It is already dark there, until 08:57 local time\. Chances are much the same all night: Kp up to 3, with 10% cloud on average\. At Kp 3, the auroral oval reaches over Yellowknife\. The Moon is up [^.]*\d{2}% lit, and may wash out a faint aurora\./,
    );
  });

  test("answer_names_the_best_hours", () => {
    // 當地凌晨 1 點起，前 3 小時是陰天，之後放晴
    const clouds = [...Array(3).fill(100), ...Array(57).fill(20)] as number[];
    const text = render({ periods: createSteadyKp(3), clouds });
    expect(text).toContain("04:00 到 08:57 最有機會：最高 Kp 3，平均雲量 20%。");
    // 三晚的列表寫同一段；整晚的數字另外列
    expect(text).toMatch(/很有機會\|+04:00 到 08:57 最有機會：Kp 3，雲量 20%\|/);

    // Kp 高的時候都被雲擋住，放晴時 Kp 已經太低
    const mismatch = {
      placeId: "banff",
      periods: createPeriods([5, 5, 1, 1, 1]),
      clouds: [...Array(5).fill(100), ...Array(55).fill(0)] as number[],
    } as const;
    expect(render(mismatch)).toMatch(
      /大概會被雲擋住。\|\|.*?01:00 到 06:00 本來最有機會（最高 Kp 5），但那時的平均雲量是 100%。/,
    );
    expect(render(mismatch)).toMatch(
      /會被雲擋住\|+01:00 到 06:00 本來最有機會（Kp 5），但雲量 100%\|/,
    );
    expect(render({ ...mismatch, locale: "en" })).toMatch(
      /Clouds will probably hide it\.\|\|.*?The best stretch would be 01:00 to 06:00 \(Kp up to 5\), but cloud cover averages 100% then\./,
    );
  });

  test("answer_treats_warnings_as_possible", () => {
    // 班夫平常太遠，09:00（UTC，當地 03:00）以後只剩預警還有效
    const warned = {
      placeId: "banff",
      periods: createSteadyKp(2),
      nowcast: createNowcast(2, 2),
      warnings: [createWarning(5, "2026-12-28T04:00:00Z", "2026-12-28T15:00:00Z")],
    } as const;
    expect(render({ ...warned, warnings: [...warned.warnings] })).toMatch(
      /有機會看到。\|\|.*?03:00 到 08:23 最有機會：NOAA 預警 Kp 可能達到 5（現在是 2），平均雲量 10%。Kp 5 時，極光帶會延伸到班夫上空。/,
    );
    expect(render({ ...warned, warnings: [...warned.warnings], locale: "en" })).toContain(
      "The best stretch is 03:00 to 08:23: a NOAA warning that Kp may reach 5 (now 2), with 10% cloud on average. At Kp 5, the auroral oval reaches over Banff.",
    );
    expect(render({ ...warned, warnings: [] })).toContain("機會很小。||");
    // 現在已經到了預警的數字，就不說可能達到
    const reached = {
      ...warned,
      nowcast: createNowcast(5.33, 5.33),
      warnings: [createWarning(4, "2026-12-28T04:00:00Z", "2026-12-28T15:00:00Z")],
    };
    const text = render({ ...reached, now: new Date("2026-12-28T08:40:00Z") });
    expect(text).toContain("NOAA 的 Kp 4 預警到 12月28日 23:00（台灣時間）都還有效。");
    expect(text).not.toContain("可能達到 4");
    expect(
      render({ ...reached, placeId: "queenstown", now: new Date("2026-12-28T08:40:00Z") }),
    ).toContain("NOAA 的 Kp 4 預警還有效（現在是 5）");
  });

  test("answer_mentions_moonlight_in_the_best_hours", () => {
    // 2027-01-16 上弦月，黃刀鎮當地凌晨月落；清晨 6 點月落之後才放晴
    const now = new Date("2027-01-16T00:00:00Z");
    const getText = (clouds: number[]) =>
      render({ now, clouds, periods: createSteadyKp(3, "2027-01-16T00:00:00Z") });
    expect(getText([...Array(12).fill(100), ...Array(48).fill(0)] as number[])).toContain(
      "極光帶會延伸到黃刀鎮上空。沒有月光。",
    );
    // 半月不會蓋過極光
    expect(getText([0])).toMatch(/部分時間有月亮，月面被照亮 \d{2}%。\|/);
    // 傍晚只有前幾個小時放晴，那時月亮都在天上
    expect(getText([...Array(6).fill(0), ...Array(54).fill(100)] as number[])).toMatch(
      /18:4\d 到 24:00|18:4\d 到隔天 00:00 最有機會：.*?月亮在天上，月面被照亮 \d{2}%。\|/,
    );
  });

  test("answer_moves_on_before_dawn", () => {
    // 黃刀鎮天黑到 08:57（14:57 UTC）；剩不到兩小時就回答下一晚，列表仍從進行中的開始
    const getText = (time: string, values: Partial<Parameters<typeof render>[0]> = {}) =>
      render({
        now: new Date(time),
        periods: createSteadyKp(3, "2026-12-28T12:00:00Z"),
        ...values,
      });
    expect(getText("2026-12-28T12:30:00Z")).toContain("當地天已經黑了，到 08:57 為止。");
    const almostOver = getText("2026-12-28T13:10:00Z");
    expect(almostOver).toMatch(/當地 12月28日晚上，18:2\d 到隔天 08:5\d 天黑。/);
    expect(almostOver).toMatch(/12月27日\|.*?進行中\|/);

    // 剩下的時段比下一晚好，先說現在：Kp 7 又晴朗，下一晚只有 Kp 3
    const storm = createPeriods([7, ...Array(27).fill(3)], "2026-12-28T12:00:00Z");
    expect(getText("2026-12-28T13:10:00Z", { periods: storm })).toMatch(
      /有機會看到。\|\|當地天已經黑了，到 08:57 為止。整晚的機會差不多：最高 Kp 7/,
    );
    // 只剩半小時不到，或剩下的時段看不到時，都說下一晚
    const next = /當地 12月28日晚上，18:2\d 到隔天 08:5\d 天黑。/;
    expect(getText("2026-12-28T14:30:00Z", { periods: storm })).toMatch(next);
    const clouds = [...Array(3).fill(100), ...Array(57).fill(10)] as number[];
    expect(getText("2026-12-28T13:10:00Z", { periods: storm, clouds })).toMatch(next);
    const calm = createPeriods([2, ...Array(27).fill(1)], "2026-12-28T12:00:00Z");
    expect(getText("2026-12-28T13:10:00Z", { placeId: "banff", periods: calm })).toMatch(
      /機會很小。\|\|當地 12月28日晚上，/,
    );
    // 夏末的夜只有一個多小時，還沒開始時不能跳過
    const summer = "2027-08-12T06:50:00Z";
    expect(getText(summer, { periods: createSteadyKp(3, "2027-08-12T06:00:00Z") })).toMatch(
      /當地 8月11日晚上，隔天 00:5\d 到 02:3\d 天黑。/,
    );
    // 春天最後一個會天黑的晚上，下一晚看不到
    expect(
      getText("2027-04-10T22:30:00Z", {
        placeId: "tromso",
        periods: createSteadyKp(3, "2027-04-10T21:00:00Z"),
      }),
    ).toContain("有機會看到。||當地天已經黑了，到 01:18 為止。");
  });

  test("answer_explains_missing_forecasts", () => {
    // Kp 或雲量只涵蓋一小部分時，不下結論並說明原因
    const partialKp = render({
      now: new Date("2026-12-28T22:00:00Z"),
      periods: createPeriods([5, 5, 5, 5, 5, 5, 5]),
    });
    expect(partialKp).toContain("還不能判斷。||");
    expect(partialKp).toContain("Kp 預報還沒涵蓋整晚，目前只知道最高 Kp 5。");
    // 逐時的雲量只到 60 小時後；第三晚已知的都是陰天，其他還不知道
    const partialClouds = render({
      now: new Date("2026-12-29T08:00:00Z"),
      periods: createSteadyKp(3),
      weatherHours: 3,
      clouds: [100],
    });
    expect(partialClouds).toContain("雲量預報還沒涵蓋整晚，有預報的時段平均 100%。");
    expect(partialClouds).toMatch(/還不能判斷\|.*?平均雲量\|\|100%\| 預報還沒涵蓋整晚\|/);
    // 知道一半以上，又都是陰天
    const knownClouds = render({ periods: createSteadyKp(4), weatherHours: 5, clouds: [100] });
    expect(knownClouds).toContain("大概會被雲擋住。||");
    expect(knownClouds).toContain("目前知道的時段都有雲，平均雲量 100%；最高 Kp 4。");
    // 逐時預報還沒到第三晚
    expect(render({ periods: createSteadyKp(4), weatherHours: 30 })).toMatch(
      /12月29日\|.*?還不能判斷\|.*?平均雲量\|\|還沒有預報\|/,
    );
    // 只有三天預報取不到時，仍列出即時推估與預警
    const withoutForecast = render({
      periods: null,
      nowcast: createNowcast(4, 4),
      warnings: [createWarning(5, "2026-12-28T04:00:00Z", "2026-12-28T15:00:00Z")],
    });
    expect(withoutForecast).toContain("01:00 到 03:00 最有機會：現在的 Kp 已經到 4");
    expect(withoutForecast).toContain("現在暫時取不到 Kp 預報。");
    expect(withoutForecast).toContain("三天預報暫時取不到，因此沒有圖。");
    expect(withoutForecast).toContain("目前地磁活躍，Kp 4。NOAA 有一則生效中的預警：");

    // 永晝時全部取不到，也要說明，後面才沒有地圖與圖表
    const summer = { now: new Date("2026-06-20T12:00:00Z"), placeId: "tromso" } as const;
    expect(render({ ...summer, periods: null, clouds: null })).toContain(
      "現在暫時取不到極光資料。",
    );
    expect(render(summer)).not.toContain("暫時取不到極光資料");
  });

  test("activity_mentions_recent_peak_and_warning", () => {
    expect(render({ periods: createPeriods([2, 1.33, 3.33]) })).toContain(
      "目前地磁活動平靜，Kp 2。三天預報裡最高是 Kp 3，在 12月28日 20:00 到 23:00（台灣時間）。",
    );
    // 每分鐘的推估比三天預報即時；預報一天只更新兩次，還沒算進預警時要說明
    const nowcast = createNowcast(0.67, 4);
    const warning = createWarning(5, "2026-12-28T04:00:00Z", "2026-12-28T15:00:00Z");
    expect(render({ periods: createPeriods([2, 3.33]), nowcast, warnings: [warning] })).toContain(
      "目前地磁活動平靜，Kp 1。過去 6 小時最高到 Kp 4。NOAA 有一則生效中的預警：12月28日 23:00（台灣時間）以前，Kp 可能達到 5，也就是輕微磁暴（G1）。三天預報還沒算進這些變化，裡面最高只有 Kp 3。",
    );
    expect(
      render({ periods: createPeriods([2, 3.33]), nowcast, warnings: [warning], locale: "en" }),
    ).toContain(
      "Geomagnetic activity is quiet right now, at Kp 1. It reached Kp 4 in the past 6 hours. A NOAA warning is in effect: Kp may reach 5, rated G1 (minor geomagnetic storm), before 15:00 UTC on December 28. The 3-day forecast has yet to take this into account and goes no higher than Kp 3.",
    );
    // 還沒生效的預警不寫在這裡
    expect(
      render({ warnings: [{ ...warning, from: new Date("2026-12-28T10:00:00Z") }] }),
    ).not.toContain("生效中的預警");
    expect(render({ warnings: null })).toContain("NOAA 的預警現在取不到。");
    // 現在比三天預報高時，不說接下來都平靜
    const rising = render({ periods: createPeriods([1, 2]), nowcast: createNowcast(4, 4) });
    expect(rising).toContain("目前地磁活躍，Kp 4。三天預報還沒算進這些變化，裡面最高只有 Kp 2。");
    expect(rising).not.toContain("都平靜");
    // 都很平靜時，差一級不算變化
    expect(render({ periods: createPeriods([0.67, 1]), nowcast: createNowcast(2, 2) })).toContain(
      "目前地磁活動平靜，Kp 2。接下來三天預報都平靜，最高 Kp 1。",
    );

    // 9-（8.67）屬於 G4，不能寫成 Kp 9，也不能和之後的 G5 當成一樣
    expect(render({ periods: createPeriods([8.67, 9]) })).toContain(
      "目前正在發生嚴重磁暴（G4），Kp 8。三天預報裡最高是 Kp 9，達到極端磁暴（G5）",
    );
    // 三天都平靜時，哪一段最高並不重要
    expect(render({ periods: createPeriods([1, 1.67, 2.33]) })).toContain(
      "目前地磁活動平靜，Kp 1。接下來三天預報都平靜，最高 Kp 2。",
    );
    // 4.67 在 NOAA 的分級已是 Kp 5（G1）
    expect(render({ periods: createPeriods([3.33, 4.67]) })).toContain(
      "目前地磁略有擾動，Kp 3。三天預報裡最高是 Kp 5，達到輕微磁暴（G1）",
    );
    expect(render({ periods: createPeriods([6.33, 2]) })).toContain(
      "目前正在發生中等磁暴（G2），Kp 6。三天預報裡最高也是 Kp 6。",
    );
    // 有缺口時只說明預報
    const gap = render({ periods: createPeriods([3], "2026-12-28T15:00:00Z") });
    expect(gap).toContain("三天預報裡最高是 Kp 3，在 12月28日 23:00 到隔天 02:00（台灣時間）。");
    expect(gap).not.toContain("目前地磁");
  });

  test("months_name_the_best_ones", () => {
    const yellowknife = render({});
    expect(yellowknife).toContain(
      "12 月到 3 月最好：一晚看 8 小時的話，平均大約有 4 小時天黑又沒有雲。8 月中到 4 月底，夜裡至少有 2 小時天黑，看得到極光。",
    );
    expect(yellowknife).toContain(
      "1996 到 2025 年的紀錄|裡，3、4 月和 9、10 月大約每六天就有一天達到磁暴，12 月大約十一天才有一天。",
    );
    expect(render({ placeId: "rovaniemi" })).toContain("3 月和 9 月最好：");
    expect(render({ placeId: "hobart" })).toMatch(
      /2 月到 10 月最好：.*?整年夜裡都會天黑，6 月的夜最長。/,
    );
    // 12 月 13.3 小時，1 月 12.9 小時
    expect(render({ placeId: "banff" })).toContain("整年夜裡都會天黑，12 月的夜最長。");
    expect(render({ locale: "en" })).toContain(
      "The best time to go is December to March: on average, expect roughly 4 of every 8 hours to be both dark and clear. From mid-August to late April, nights have at least 2 hours of darkness.",
    );
    // 統計文字裡的「每六天」「十一天」和資料一致
    const [, , march, april, , , , , september, october, , december] = STORM_DAYS.percent;
    expect(Math.round(400 / (march + april + september + october))).toBe(6);
    expect(Math.round(100 / december)).toBe(11);
  });

  test("month_parts_split_the_month_in_three", () => {
    const t = i18next.createInstance();
    void t.init({ resources, lng: "zh-TW", initAsync: false });
    const getPart = (day: string) =>
      formatMonthPart(t.getFixedT("zh-TW", "aurora"), `09-${day}`, "zh-TW").replace("\u00a0", " ");
    expect(["01", "10", "11", "20", "21", "30"].map(getPart)).toEqual([
      "9 月初",
      "9 月初",
      "9 月中",
      "9 月中",
      "9 月底",
      "9 月底",
    ]);
  });

  test("place_table_lists_every_place", () => {
    const text = render({ placeId: "tromso" });
    expect(text).toContain("18 個熱門地點比較");
    const { places, countries } = resources["zh-TW"].aurora;
    for (const { id, country } of AURORA_PLACES) {
      expect(text, id).toMatch(new RegExp(`${places[id]}\\|+ \\|${countries[country]}\\|`));
    }
    // 最好的月份、看得到的期間、雲量，以及有機會、很有機會需要的 Kp
    expect(text).toMatch(/黃刀鎮\|+ \|加拿大\|+12 月到 3 月 \|8 月中到 4 月底\|+53%\|+0 \/ 3\|/);
    expect(text).toMatch(/荷巴特\|+ \|澳洲\|+2 月到 10 月 \|整年\|+\d{2}%\|+5 \/ 7\|/);

    // 地點只用在極光頁，不放進全站共用的城市
    const cityIds: string[] = CITIES.map(({ id }) => id);
    expect(AURORA_PLACES.filter(({ id }) => cityIds.includes(id))).toEqual([]);
  });

  test("aurora_faq_answers_first", () => {
    const text = render({});
    for (const [question, answer] of [
      ["台灣看得到極光嗎？", "台灣看不到極光。"],
      ["去哪裡最容易看到極光？", "加拿大北部和阿拉斯加比較有利"],
      ["要待幾晚才看得到？", "至少三晚。"],
      ["晚上幾點看最好？", "當地晚上 10 點到凌晨 2 點最好"],
    ]) {
      expect(text).toContain(`${question}||${answer}`);
    }
  });

  test("nights_explain_darkness", () => {
    // 特羅姆瑟的永晝：不顯示時段
    const summer = render({
      now: new Date("2026-06-20T12:00:00Z"),
      placeId: "tromso",
      periods: null,
    });
    expect(summer).toContain("接下來三晚天色都不夠暗，看不到極光。");
    expect(summer).not.toContain("進行中");

    // 黃刀鎮當地凌晨 1 點，這一晚正在進行；預報只有 6 小時
    const winter = render({});
    expect(winter).toMatch(/12月27日\|.*週日\|.*進行中\|.*到 \d{2}:\d{2}\|/);
    expect(winter).not.toMatch(/12月27日\|[^天]*天黑\|\|\d{2}:\d{2} 到/);
    expect(winter).toContain("預報還沒涵蓋整晚");
    expect(winter).toContain("還沒有預報");
    expect(winter).toMatch(/\d{2}:\d{2} 到隔天 \d{2}:\d{2}\|/);

    // 費爾班克斯夏末過了午夜才天黑，實際是 8 月 25 日
    const late = {
      now: new Date("2027-08-24T22:00:00Z"),
      placeId: "fairbanks",
      periods: null,
    } as const;
    expect(render(late)).toMatch(/8月24日\|.*?隔天 00:\d{2} 到 0[34]:\d{2}\|/);
    expect(render({ ...late, locale: "en" })).toMatch(
      /Aug 24\|.*?00:\d{2} to 0[34]:\d{2} the next day\|/,
    );
  });

  test("local_nights_report_polar_night_and_daylight", () => {
    const place = resolveAuroraPlace("tromso");
    const conditions = {
      chance: "unknown",
      best: null,
      kp: null,
      cloud: null,
      moon: { illumination: 0.5, visibility: "all" },
    } as const;
    const night = { date: "2026-12-28", darkness: "allDay", ...conditions } as const;
    const local = getLocalNights({ nights: [night, night], map: null }, place, NOW);
    expect(local).toMatchObject({
      offset: { fromTaipei: -7, fromUtc: 1 },
      offsetChange: null,
      isDarkNow: true,
    });
    expect(local.nights).toEqual([night, night]);

    // 荷巴特的傍晚，天還沒黑
    const text = render({ placeId: "hobart", map: parseAuroraMap(createAuroraMap(NOW)) });
    expect(text).toContain("那裡現在天色不夠暗，有極光也看不到。");
    expect(text).toContain("比台灣快 3 小時");
  });

  test("nights_explain_clock_change", () => {
    // 歐洲在 2027 年 3 月 28 日改為夏令時間，紐西蘭在 4 月 4 日結束夏令時間
    const spring = {
      now: new Date("2027-03-26T12:00:00Z"),
      placeId: "tromso",
      periods: null,
    } as const;
    expect(render(spring)).toContain(
      "時刻是特羅姆瑟當地時間，比台灣慢 7 小時，3月28日起慢 6 小時。",
    );
    expect(render({ ...spring, locale: "en" })).toContain(
      "Times are local to Tromsø (UTC+1, changing to UTC+2 on March 28).",
    );
    expect(
      render({ now: new Date("2027-04-02T12:00:00Z"), placeId: "queenstown", periods: null }),
    ).toContain("比台灣快 5 小時，4月4日起快 4 小時。");
    // 改變發生在三晚之後時不提
    expect(
      render({ now: new Date("2027-03-22T12:00:00Z"), placeId: "tromso", periods: null }),
    ).toContain("比台灣慢 7 小時。");
  });

  test("daily_peaks_state_period_and_status", () => {
    // 台灣時間 28 日 14 時起，跨到 29 日 11 時
    const [first, ...rest] = createPeriods([3, 1, 2, 2, 5, 2, 2]);
    const text = render({ periods: [{ ...first, status: "observed" }, ...rest] });
    expect(text).toMatch(/12月28日\|+Kp 3\| \|14:00 到 17:00\| \|已觀測\|/);
    expect(text).toMatch(/12月29日\|+Kp 5（G1）\| \|02:00 到 05:00\| \|預報只到 11:00\|/);
  });

  test("missing_sources_are_explained_separately", () => {
    const map = parseAuroraMap(createAuroraMap(NOW));
    const { issuedAt, days } = parseOutlook(createOutlook(NOW));
    const outlook = { issuedAt, days: days.filter(({ date }) => date >= "2026-12-28") };

    const withoutMap = render({ outlook });
    expect(withoutMap).toContain("極光機率地圖暫時取不到");
    expect(withoutMap).toContain("現在的地磁活動");
    expect(withoutMap).toContain(
      "NOAA 在 12月21日預估，12月28日到 1月16日最高是 Kp 4，在 12月31日和1月10日到 1月11日。",
    );
    expect(withoutMap).not.toContain("模型算出");

    const withoutKp = render({ periods: null, map, outlook });
    expect(withoutKp).toContain("現在暫時取不到 Kp 預報");
    expect(withoutKp).toContain("暫時取不到|");
    expect(withoutKp).toContain("模型算出黃刀鎮上空");
    expect(withoutKp).not.toContain("現在的地磁活動");
    expect(withoutKp).toContain("還不能判斷。");

    const withoutOutlook = render({ map });
    expect(withoutOutlook).toContain("展望暫時取不到");
    expect(withoutOutlook).toContain("每天最高的 Kp");
  });
});
