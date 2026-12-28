import { afterEach, expect, test, vi } from "vite-plus/test";

import { retryFetch } from "./retry-fetch";

const URL = "https://skywell.test/moon.data";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(statuses: number[]) {
  const fetch = vi.fn(async () => new Response(null, { status: statuses.shift() ?? 200 }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

test("page_data_is_retried_when_server_is_busy", async () => {
  const fetch = stubFetch([503, 503]);
  expect((await retryFetch(new Request(URL), [0, 0])).status).toBe(200);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("retry_gives_up_after_two_attempts", async () => {
  const fetch = stubFetch([503, 503, 503, 503]);
  expect((await retryFetch(new Request(URL), [0, 0])).status).toBe(503);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("other_failures_and_submissions_are_not_retried", async () => {
  for (const [method, status] of [
    ["POST", 503],
    ["GET", 500],
    ["GET", 404],
  ] as const) {
    const fetch = stubFetch([status]);
    expect((await retryFetch(new Request(URL, { method }), [0, 0])).status).toBe(status);
    expect(fetch).toHaveBeenCalledTimes(1);
  }
});
