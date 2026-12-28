import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { MemoryRouter } from "react-router";
import { describe, expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import type { AuroraForecast } from "@/lib/aurora/aurora-forecast.server";
import { parseAuroraMap } from "@/lib/aurora/aurora-map.server";
import { getCurrentKp, getPeakKp, type KpPeriod } from "@/lib/aurora/kp-forecast.server";
import { getAuroraNights } from "@/lib/aurora/nights.server";
import { parseOutlook } from "@/lib/aurora/outlook.server";
import { type AuroraPlaceId, resolveAuroraPlace } from "@/lib/aurora/places";
import resources from "@/locales/all.server";

import { createAuroraMap, createOutlook } from "../../../e2e/fixtures/aurora-sources";
import { getLocalNights } from "./local-nights.server";
import Aurora from "./route";

const HOUR = 3_600_000;
const NOW = new Date("2026-12-28T07:00:00Z");

/** NOAA 的分級：Kp 以三分之一為單位，9-（8.67）仍屬於 G4，9 才是 G5 */
function getScale(kp: number) {
  if (kp >= 9) return "G5";
  if (kp >= 7.67) return "G4";
  if (kp >= 6.67) return "G3";
  if (kp >= 5.67) return "G2";
  if (kp >= 4.67) return "G1";
  return null;
}

/** 從 now 所在的時段開始，每 3 小時一筆 */
function createPeriods(values: number[], start = "2026-12-28T06:00:00Z"): KpPeriod[] {
  return values.map((kp, index) => ({
    start: new Date(Date.parse(start) + index * 3 * HOUR),
    end: new Date(Date.parse(start) + (index + 1) * 3 * HOUR),
    kp,
    status: "predicted",
    stormScale: getScale(kp),
  }));
}

function render({
  now = NOW,
  placeId = "yellowknife",
  locale = "zh-TW",
  periods = createPeriods([2, 3]),
  map = null,
  outlook = null,
}: {
  now?: Date;
  placeId?: AuroraPlaceId;
  locale?: Locale;
  periods?: KpPeriod[] | null;
  map?: AuroraForecast["map"];
  outlook?: AuroraForecast["outlook"];
}): string {
  const place = resolveAuroraPlace(placeId);
  const nights = getAuroraNights(now, place, periods);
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
    map: map && { ...map, areas: map.areas.north, coastline: "", darkArea: "" },
    outlook,
    local: getLocalNights({ nights, map }, place, now),
  };
  const i18n = i18next.createInstance();
  void i18n
    .use(initReactI18next)
    .init({ resources, lng: locale, interpolation: { escapeValue: false }, initAsync: false });

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[locale === "en" ? "/en/aurora" : "/aurora"]}>
        <Aurora {...({ loaderData } as unknown as ComponentProps<typeof Aurora>)} />
      </MemoryRouter>
    </I18nextProvider>,
  );
  return html.replace(/<svg.*?<\/svg>/gs, "[svg]").replace(/<[^>]+>/g, "|");
}

describe("極光頁", () => {
  test("answer_describes_activity_and_peak", () => {
    expect(render({ periods: createPeriods([2, 1.33, 3.33]) })).toContain(
      "目前地磁活動平靜，Kp 2。接下來三天最高是 Kp 3，在 12月28日 20:00 到 23:00（台灣時間）。",
    );
    // 9-（8.67）屬於 G4，不能寫成 Kp 9，也不能和之後的 G5 當成一樣
    expect(render({ periods: createPeriods([8.67, 9]) })).toContain(
      "目前正在發生嚴重磁暴（G4），Kp 8。接下來三天最高是 Kp 9，達到極端磁暴（G5）",
    );
    // 三天都平靜時，哪一段最高並不重要
    expect(render({ periods: createPeriods([1, 1.67, 2.33]) })).toContain(
      "目前地磁活動平靜，Kp 1。接下來三天預報都平靜，最高 Kp 2。",
    );
    // 4.67 在 NOAA 的分級已是 Kp 5（G1）
    expect(render({ periods: createPeriods([3.33, 4.67]) })).toContain(
      "目前地磁略有擾動，Kp 3。接下來三天最高是 Kp 5，達到輕微磁暴（G1）",
    );
    expect(render({ periods: createPeriods([6.33, 2]) })).toContain(
      "目前正在發生中等磁暴（G2），Kp 6。接下來三天最高也是 Kp 6。",
    );
    expect(render({ periods: createPeriods([4, 5]), locale: "en" })).toContain(
      "Geomagnetic activity is elevated right now, at Kp 4. The forecast for the next three days peaks at Kp 5, rated G1 (minor geomagnetic storm), on December 28 from 09:00 to 12:00 UTC.",
    );
    // 有缺口時只說明預報
    const gap = render({ periods: createPeriods([3], "2026-12-28T15:00:00Z") });
    expect(gap).toContain("接下來三天最高是 Kp 3，在 12月28日 23:00 到隔天 02:00（台灣時間）。");
    expect(gap).not.toContain("目前地磁");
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
      /Aug 24\|.*?Next day, 00:\d{2} to 0[34]:\d{2}\|/,
    );
  });

  test("local_nights_report_polar_night_and_daylight", () => {
    const place = resolveAuroraPlace("tromso");
    const moon = { illumination: 0.5, visibility: "all" } as const;
    const local = getLocalNights(
      { nights: [{ date: "2026-12-28", darkness: "allDay", kp: null, moon }], map: null },
      place,
      NOW,
    );
    expect(local).toMatchObject({
      offset: { fromTaipei: -7, fromUtc: 1 },
      offsetChange: null,
      isDarkNow: true,
    });
    expect(local.nights).toEqual([{ date: "2026-12-28", darkness: "allDay", kp: null, moon }]);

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
    expect(withoutMap).toContain("每 3 小時的 Kp 指數");
    expect(withoutMap).toContain(
      "NOAA 在 12月21日預估，到 1月16日為止最高是 Kp 4，在 12月31日和1月10日到 1月11日。",
    );
    expect(withoutMap).not.toContain("模型算出");

    const withoutKp = render({ periods: null, map, outlook });
    expect(withoutKp).toContain("現在暫時取不到 Kp 預報");
    expect(withoutKp).toContain("暫時取不到|");
    expect(withoutKp).toContain("模型算出黃刀鎮上空");
    expect(withoutKp).not.toContain("每 3 小時的 Kp 指數");

    const withoutOutlook = render({ map });
    expect(withoutOutlook).toContain("展望暫時取不到");
    expect(withoutOutlook).toContain("每天最高的 Kp");
  });
});
