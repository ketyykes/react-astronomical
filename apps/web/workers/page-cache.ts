import { stripLocalePrefix } from "@/i18n/config";
import { prefersMarkdown } from "@/lib/prefers-markdown";

// 多久內視為最新，以及最久還能使用多久。頁面含有「現在」的數值，不可放太久
const FRESH_MS = 60_000;
const MAX_AGE_MS = 10 * 60_000;

// 需要登入的頁面，以及有自己的快取或流量限制的介面
const EXCLUDED_PATH = /^\/(login|dashboard|api|mcp)(\/|$)/;
const CACHEABLE_TYPE = /^text\/(html|markdown|x-script)\b/;

const STORED_AT = "X-Stored-At";
const ORIGINAL_CACHE_CONTROL = "X-Original-Cache-Control";
const ORIGINAL_VARY = "X-Original-Vary";

interface PageCacheOptions {
  // caches.default 用到的部分；本機或不支援時為 undefined
  cache: Pick<Cache, "match" | "put"> | undefined;
  // 舊版頁面指向的檔案在部署後就不存在，不同版本要分開
  buildId: string;
  render: (request: Request) => Promise<Response>;
  waitUntil: (promise: Promise<unknown>) => void;
}

function isCacheable(request: Request): boolean {
  if (request.method !== "GET") {
    return false;
  }
  const { pathname, searchParams } = new URL(request.url);
  let path: string;
  try {
    // React Router 比對時會解碼且不分大小寫；換頁資料的網址以 .data 結尾
    path = decodeURIComponent(pathname)
      .toLowerCase()
      .replace(/\.data$/, "");
  } catch {
    return false;
  }
  path = stripLocalePrefix(path);
  // 網址裡有生日，不可留下
  if (path.startsWith("/birthday") && searchParams.has("date")) {
    return false;
  }
  return !EXCLUDED_PATH.test(path);
}

function getKey(request: Request, buildId: string): string {
  const url = new URL(request.url);
  url.searchParams.append("__build", buildId);
  // Accept 的寫法很多種，只分成要不要 Markdown
  url.searchParams.append("__format", prefersMarkdown(request) ? "md" : "html");
  return url.href;
}

function canStore({ status, headers }: Response): boolean {
  return (
    status === 200 &&
    !headers.has("Set-Cookie") &&
    CACHEABLE_TYPE.test(headers.get("Content-Type") ?? "")
  );
}

async function store(cache: Pick<Cache, "put">, key: string, response: Response) {
  const headers = new Headers(response.headers);
  headers.set(STORED_AT, String(Date.now()));
  headers.set(ORIGINAL_CACHE_CONTROL, headers.get("Cache-Control") ?? "");
  headers.set("Cache-Control", `public, max-age=${MAX_AGE_MS / 1000}`);
  // 鍵已經區分 Markdown，不需要再依 Accept 分開
  headers.delete("Vary");
  headers.set(ORIGINAL_VARY, response.headers.get("Vary") ?? "");
  await cache.put(key, new Response(response.body, { headers }));
}

/** 還原成存入前的標頭，並加上存放的秒數 */
function restore(stored: Response, age: number): Response {
  const headers = new Headers(stored.headers);
  for (const [name, original] of [
    ["Cache-Control", ORIGINAL_CACHE_CONTROL],
    ["Vary", ORIGINAL_VARY],
  ]) {
    const value = headers.get(original);
    headers.delete(original);
    headers.delete(name);
    if (value) {
      headers.set(name, value);
    }
  }
  headers.delete(STORED_AT);
  headers.set("Age", String(Math.floor(age / 1000)));
  return new Response(stored.body, { headers });
}

/**
 * 公開頁面在短時間內重複使用同一份結果，不必每次渲染；渲染一頁的 CPU 時間多半超過 Workers 免費方案的上限。
 * 稍舊時先回應舊的，再於背景更新。快取沒有作用時直接渲染
 */
export async function serveWithPageCache(
  request: Request,
  { cache, buildId, render, waitUntil }: PageCacheOptions,
): Promise<Response> {
  if (!cache || !isCacheable(request)) {
    return render(request);
  }
  const key = getKey(request, buildId);
  const logError = (error: unknown) => console.error("Page cache failed", error);

  const stored = await cache.match(key).catch(logError);
  const age = Date.now() - Number(stored?.headers.get(STORED_AT));
  if (stored && age < MAX_AGE_MS) {
    if (age >= FRESH_MS) {
      const refresh = async () => {
        const response = await render(request);
        if (canStore(response)) {
          await store(cache, key, response);
        }
      };
      waitUntil(refresh().catch(logError));
    }
    return restore(stored, age);
  }

  const response = await render(request);
  if (canStore(response)) {
    waitUntil(store(cache, key, response.clone()).catch(logError));
  }
  return response;
}
