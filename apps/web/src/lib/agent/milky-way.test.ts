import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";
import { action as mcpAction } from "@/routes/mcp";

const ORIGIN = "https://example.com";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-28T05:32:00Z"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function load(search = "") {
  const request = new Request(`${ORIGIN}/api/v1/milky-way${search}`);
  return loader({ request, params: { "*": "milky-way" } });
}

async function loadData(search: string) {
  const response = await load(search);
  expect(response.status, search).toBe(200);
  return response.json();
}

test("milky_way_resource_answers_by_date", async () => {
  // 預設是今晚：十二月的台北看不到，並給出下一次
  const { data: tonight } = await loadData("");
  expect(tonight).toMatchObject({
    city: { id: "taipei" },
    date: "2026-12-28",
    visible: false,
    reason: "too_close_to_sun",
    windows: [],
    visibleMinutes: 0,
    highest: null,
  });
  expect(tonight.nextVisibleNight.date).toBe("2027-02-02");
  expect(tonight.nextVisibleNight.windows[0].start).toMatch(/^2027-02-03T04:4\d:\d\d\+08:00$/);
  expect(tonight.nextVisibleNight.highest.direction).toBe("SE");

  // 無月的七月
  const { data: summer, meta } = await loadData("?city=tokyo&date=2027-07-04&lang=en");
  expect(summer).toMatchObject({ date: "2027-07-04", visible: true, reason: null });
  expect(summer.city.name).toBe("Tokyo");
  expect(summer.windows).toHaveLength(1);
  expect(summer.windows[0].start).toMatch(/^2027-07-04T20:4\d:\d\d\+09:00$/);
  expect(summer.highest).toMatchObject({ direction: "S", altitudeDegrees: 25 });
  expect(summer.moon.illuminationFraction).toBeLessThan(0.02);
  // 當晚就看得到時，下一次是之後的另一晚
  expect(summer.nextVisibleNight.date).toBe("2027-07-05");
  expect(meta.url).toBe(`${ORIGIN}/en/milky-way?city=tokyo&date=2027-07-04`);

  const { data: full } = await loadData("?date=2027-06-18");
  expect(full).toMatchObject({ visible: false, reason: "moonlight", darkWindows: [{}] });
  const { data: london } = await loadData("?city=london&date=2027-07-04");
  expect(london).toMatchObject({ reason: "never_high_enough", nextVisibleNight: null });

  // 網頁只有今晚起的 12 個月，超出時回報錯誤而不是默默改成今晚
  for (const date of ["2027-02-30", "2027-2-1", "tomorrow", "2026-12-27", "2027-12-29"]) {
    const response = await load(`?date=${date}`);
    expect(response.status, date).toBe(400);
    const { error } = await response.json();
    expect(JSON.stringify(error), date).toContain("2026-12-28");
  }
  await loadData("?date=2027-12-28");

  const response = await mcpAction({
    request: new Request(`${ORIGIN}/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "get_milky_way", arguments: { city: "tokyo", date: "2027-07-04" } },
      }),
    }),
  });
  expect(await response.text()).toContain("milky-way?city=tokyo&date=2027-07-04");
});
