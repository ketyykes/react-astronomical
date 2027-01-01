import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { serveWithPageCache } from "./page-cache";

const ORIGIN = "https://example.com";

/** 與 Cloudflare 的 Cache API 相同：以網址為鍵，不存帶有 Set-Cookie 或不可快取的回應 */
function createCache() {
  const stored = new Map<string, Response>();
  return {
    stored,
    match: vi.fn(async (key: string) => stored.get(key)?.clone()),
    put: vi.fn(async (key: string, response: Response) => {
      const control = response.headers.get("Cache-Control") ?? "";
      expect(control).toMatch(/max-age=\d+/);
      expect(response.headers.has("Set-Cookie")).toBe(false);
      const copy = new Response(await response.text(), response);
      // Cloudflare 會自行加上存入的時間
      copy.headers.set("Last-Modified", new Date().toUTCString());
      stored.set(key, copy);
    }),
  };
}

function createPage(body: string, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  for (const [name, value] of [
    ["Content-Type", "text/html; charset=utf-8"],
    ["Cache-Control", "no-store"],
    ["Vary", "Accept"],
  ]) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(body, { ...init, headers });
}

describe("頁面快取", () => {
  let cache: ReturnType<typeof createCache>;
  let background: Promise<unknown>[];
  let render: ReturnType<typeof vi.fn<(request: Request) => Promise<Response>>>;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-28T08:00:00Z") });
    cache = createCache();
    background = [];
    let count = 0;
    render = vi.fn(async () => createPage(`第 ${++count} 次`));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function get(path: string, init?: RequestInit, buildId = "a") {
    const response = await serveWithPageCache(new Request(`${ORIGIN}${path}`, init), {
      cache,
      buildId,
      render,
      waitUntil: (promise) => background.push(promise),
    });
    const body = await response.text();
    // 背景工作在回應送出之後才開始
    const isRenderedBeforeResponse = render.mock.calls.length > 0;
    await vi.advanceTimersByTimeAsync(100);
    await Promise.all(background.splice(0));
    return { body, response, isRenderedBeforeResponse };
  }

  test("fresh_page_is_served_without_rendering", async () => {
    const first = await get("/planets?city=tokyo");
    vi.advanceTimersByTime(40_000);
    const second = await get("/planets?city=tokyo");

    expect(render).toHaveBeenCalledOnce();
    expect(second.body).toBe(first.body);
    expect(second.response.status).toBe(200);
    // 除了給 Cloudflare 的時間，標頭與第一次完全相同；瀏覽器仍然不儲存頁面
    const getHeaders = ({ headers }: Response) => {
      const copy = new Headers(headers);
      copy.delete("Cloudflare-CDN-Cache-Control");
      return Object.fromEntries(copy);
    };
    expect(getHeaders(second.response)).toEqual(getHeaders(first.response));
    expect(second.response.headers.get("Cache-Control")).toBe("no-store");
  });

  test("stale_page_is_served_and_refreshed", async () => {
    await get("/moon");
    vi.advanceTimersByTime(5 * 60_000);
    render.mockClear();
    const stale = await get("/moon");
    expect(stale.body).toBe("第 1 次");
    // 訪客不必等渲染
    expect(stale.isRenderedBeforeResponse).toBe(false);
    expect(render).toHaveBeenCalledOnce();
    expect((await get("/moon")).body).toBe("第 2 次");

    // 背景更新失敗時沿用舊的，不影響訪客
    vi.advanceTimersByTime(5 * 60_000);
    vi.spyOn(console, "error").mockImplementation(() => {});
    render.mockRejectedValueOnce(new Error("render failed"));
    expect((await get("/moon")).body).toBe("第 2 次");
    // 錯誤頁不可取代原本的內容
    render.mockResolvedValueOnce(createPage("出錯了", { status: 500 }));
    expect((await get("/moon")).body).toBe("第 2 次");

    vi.advanceTimersByTime(5 * 60_000);
    expect((await get("/moon")).body).toBe("第 3 次");
  });

  test("time_sensitive_pages_are_not_served_stale", async () => {
    // 過境與發射只有幾分鐘，不可用舊的「進行中」
    for (const path of ["/iss", "/en/launches", "/iss.data?city=tokyo"]) {
      const { body } = await get(path);
      vi.advanceTimersByTime(50_000);
      expect((await get(path)).body, path).toBe(body);
      vi.advanceTimersByTime(20_000);
      expect((await get(path)).body, path).not.toBe(body);
    }
  });

  test("versions_are_cached_separately", async () => {
    await get("/moon");
    const markdown = { headers: { Accept: "text/markdown" } };
    for (const [path, init, buildId] of [
      ["/moon", markdown, "a"],
      ["/moon?city=tokyo", undefined, "a"],
      ["/en/moon", undefined, "a"],
      ["/moon", undefined, "b"],
    ] as const) {
      const calls = render.mock.calls.length;
      const { body } = await get(path, init, buildId);
      expect(render, `${path} ${buildId}`).toHaveBeenCalledTimes(calls + 1);
      expect((await get(path, init, buildId)).body).toBe(body);
    }
    // Accept 的寫法不同，但都要 HTML
    const browser = { headers: { Accept: "text/html,application/xhtml+xml,*/*;q=0.8" } };
    expect((await get("/moon", browser)).body).toBe("第 1 次");
  });

  test("private_and_dynamic_requests_are_not_cached", async () => {
    for (const path of [
      "/birthday?date=1995-08-17&city=taipei",
      "/en/birthday?date=1995-08-17",
      "/birthday.data?date=1995-08-17",
      "/constellations/zodiac?date=1995-08-17",
      "/en/constellations/zodiac.data?date=1995-08-17",
      "/login",
      "/en/login",
      "/dashboard",
      "/dashboard.data",
      "/en/dashboard/",
      "/api/v1/moon",
      "/API/v1/moon",
      "/%61pi/v1/moon",
      "/mcp",
      "/mcp/",
    ]) {
      await get(path);
      await get(path);
      expect(render, path).toHaveBeenCalledTimes(2);
      render.mockClear();
    }
    await get("/moon", { method: "POST" });
    expect(cache.match).not.toHaveBeenCalled();
    expect(cache.put).not.toHaveBeenCalled();

    for (const response of [
      createPage("找不到", { status: 404 }),
      new Response(null, { status: 302, headers: { Location: "/calendar/2027" } }),
      createPage("登入", { headers: { "Set-Cookie": "session=1" } }),
      createPage("BEGIN:VCALENDAR", { headers: { "Content-Type": "text/calendar" } }),
    ]) {
      render.mockResolvedValueOnce(response);
      await get("/moon");
    }
    expect(cache.put).not.toHaveBeenCalled();
    // 沒有填生日的頁面可以快取
    await get("/birthday");
    expect(cache.put).toHaveBeenCalledOnce();
  });

  test("edge_cache_uses_remaining_time", async () => {
    const EDGE = "Cloudflare-CDN-Cache-Control";
    const first = await get("/moon");
    // 剛產生：1 分鐘內最新，之後 9 分鐘先用舊的
    expect(first.response.headers.get(EDGE)).toBe(
      "public, max-age=60, stale-while-revalidate=540, stale-if-error=1740",
    );
    // 瀏覽器仍然不儲存
    expect(first.response.headers.get("Cache-Control")).toBe("no-store");

    // 已經存放 40 秒與 5 分鐘，兩層合計不超過 10 分鐘
    vi.advanceTimersByTime(40_000 - 100);
    expect((await get("/moon")).response.headers.get(EDGE)).toBe(
      "public, max-age=20, stale-while-revalidate=540, stale-if-error=1740",
    );
    vi.advanceTimersByTime(260_000 - 100);
    expect((await get("/moon")).response.headers.get(EDGE)).toBe(
      "public, max-age=0, stale-while-revalidate=300, stale-if-error=1500",
    );
    // 過境與發射不使用舊的
    expect((await get("/iss")).response.headers.get(EDGE)).toBe("public, max-age=60");
  });

  test("timeless_pages_are_kept_for_a_day", async () => {
    for (const path of [
      "/black-hole",
      "/en/exoplanets?planet=ross-128-b",
      "/scale.data",
      "/moon/2027?city=tokyo",
    ]) {
      const { body, response } = await get(path);
      expect(response.headers.get("Cloudflare-CDN-Cache-Control"), path).toBe(
        "public, max-age=86400",
      );
      vi.advanceTimersByTime(5 * 60 * 60_000);
      expect((await get(path)).body, path).toBe(body);
      // 新的部署會重新產生
      expect((await get(path, undefined, "b")).body, path).not.toBe(body);
    }
  });

  test("uncacheable_responses_are_marked_no_store", async () => {
    const getEdge = async (path: string, response?: Response, init?: RequestInit) => {
      if (response) render.mockResolvedValueOnce(response);
      return (await get(path, init)).response.headers.get("Cloudflare-CDN-Cache-Control");
    };
    const json = { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" };
    for (const [path, response, init] of [
      ["/login"],
      ["/dashboard.data"],
      ["/birthday?date=1995-08-17"],
      // API 要計入流量限制，即使本身可以快取
      ["/api/v1/moon", new Response("{}", { headers: json })],
      ["/moon", createPage("找不到", { status: 404 })],
      ["/calendar", new Response(null, { status: 302, headers: { Location: "/calendar/2027" } })],
      ["/moon", createPage("登入", { headers: { "Set-Cookie": "session=1" } })],
      // 沒有標示時間的回應，Cloudflare 預設會存 2 小時
      ["/robots.txt", new Response("User-agent: *", { headers: { "Content-Type": "text/plain" } })],
      ["/moon", undefined, { method: "POST" }],
    ] as [string, Response?, RequestInit?][]) {
      expect(await getEdge(path, response, init), path).toBe("no-store");
    }
    // 自己標示了公開時間的資源照原本的規則
    const calendar = { "Content-Type": "text/calendar", "Cache-Control": "public, max-age=21600" };
    expect(await getEdge("/calendar.ics", new Response("", { headers: calendar }))).toBeNull();
  });

  test("page_renders_when_cache_fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    cache.match.mockRejectedValue(new Error("unavailable"));
    cache.put.mockRejectedValue(new Error("unavailable"));
    expect((await get("/moon")).body).toBe("第 1 次");
    expect((await get("/moon")).body).toBe("第 2 次");

    const response = await serveWithPageCache(new Request(`${ORIGIN}/moon`), {
      cache: undefined,
      buildId: "a",
      render,
      waitUntil: () => {},
    });
    expect(await response.text()).toBe("第 3 次");
  });
});
