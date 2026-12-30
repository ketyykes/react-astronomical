import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import { getBirthdaySky } from "@/lib/astronomy/birthday.server";
import { resolveCity } from "@/lib/cities";
import { loader } from "@/routes/api.v1.$";

import { createApproachResponse } from "../../../e2e/fixtures/asteroid-source";
import {
  createAuroraMap,
  createKpForecast,
  createOutlook,
} from "../../../e2e/fixtures/aurora-sources";
import { createWeather } from "../../../e2e/fixtures/weather-source";

const NOW = new Date("2026-12-27T10:00:00Z");
// 2026-12-27 取自 wheretheiss.at 的真實根數
const ISS_ELEMENTS = {
  line1: "1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991",
  line2: "2 25544  51.6322  67.3895 0006565 170.3643 189.7473 15.50007816601598",
};

// 發射、太空站、極光、小行星與天氣的外部來源；其他資源不需要
function createSourceFetch() {
  const createLaunch = (id: string, net: string, precision: string) => ({
    id,
    net,
    net_precision: { abbrev: precision },
    status: { abbrev: "Go" },
    launch_service_provider: { name: "Avio S.p.A" },
    rocket: { configuration: { name: "Vega-C" } },
    mission: null,
    pad: { location: { name: "Guiana Space Centre, French Guiana" } },
  });
  return vi.fn(async (url: string) => {
    if (url.includes("thespacedevs")) {
      return Response.json({
        results: [
          createLaunch("exact", "2026-12-28T09:44:25Z", "SEC"),
          createLaunch("date", "2027-01-05T00:00:00Z", "DAY"),
        ],
      });
    }
    if (url.includes("k-index")) {
      return Response.json(createKpForecast(NOW));
    }
    if (url.includes("ovation")) {
      return Response.json(createAuroraMap(NOW));
    }
    if (url.includes("27-day")) {
      return new Response(createOutlook(NOW));
    }
    if (url.includes("cad.api")) {
      return Response.json(createApproachResponse(NOW));
    }
    if (url.includes("locationforecast")) {
      return Response.json(createWeather(NOW));
    }
    return Response.json(ISS_ELEMENTS);
  });
}

function load(slug: string, search: string) {
  const request = new Request(`https://example.com/api/v1/${slug}${search}`);
  return loader({ request, params: { "*": slug } });
}

// 外部來源的資料會快取在模組內，因此不與 api.test.ts 的來源失效測試放在同一個檔案
describe("API 的時刻", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
    vi.stubGlobal("fetch", createSourceFetch());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("times_use_city_offset", async () => {
    // 這幾個以地點選擇，沒有 city 參數
    const locations: Record<string, Record<string, string>> = {
      aurora: { place: "fairbanks" },
      "sun-spots": { spot: "alishan" },
      "stargazing-spots": { spot: "tataka" },
      "street-sunsets": {},
    };
    for (const { slug, example } of AGENT_RESOURCES) {
      const location = locations[slug] ?? { city: "new-york" };
      const search = `?${new URLSearchParams({ ...location, ...example })}`;
      const response = await load(slug, search);
      expect(response.status, slug).toBe(200);
      const { data } = await response.json();
      // 沒有任何時刻還是世界時的寫法
      expect(JSON.stringify(data), slug).not.toMatch(/T\d\d:\d\d[\d:.]*Z"/);
    }

    const summer = await load("birthday", "?date=1990-05-20&city=london");
    const { data } = await summer.json();
    expect(data.chartTime).toMatch(/^1990-05-20T2\d:\d\d:\d\d\+01:00$/);
    // 換了寫法，仍是同一時刻
    const sky = getBirthdaySky("1990-05-20", resolveCity("london"), NOW);
    expect(Date.parse(data.chartTime)).toBe(Math.floor(+sky.chart.time / 1000) * 1000);
  });

  test("imprecise_launch_times_stay_in_utc", async () => {
    const response = await load("launches", "?city=new-york");
    const { launches } = (await response.json()).data;
    expect(launches).toMatchObject([
      { id: "exact", time: "2026-12-28T04:44:25-05:00" },
      // 只確定到日期，換算成紐約時間會變成前一天
      { id: "date", time: "2027-01-05T00:00:00+00:00" },
    ]);
  });
});
