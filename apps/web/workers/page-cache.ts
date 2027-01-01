import { stripLocalePrefix } from "@/i18n/config";
import { prefersMarkdown } from "@/lib/prefers-markdown";

interface CachePolicy {
  // 多久內視為最新
  freshMs: number;
  // 最久還能使用多久，超過「最新」的部分會在背景更新
  maxAgeMs: number;
}

const MINUTE = 60_000;
// 瀏覽器會補上經過的時間（src/lib/server-clock.ts），但文字與清單仍是產生當時的
const DEFAULT_POLICY: CachePolicy = { freshMs: MINUTE, maxAgeMs: 10 * MINUTE };
// 過境與發射只有幾分鐘，不使用過期的內容
const TIME_SENSITIVE_POLICY: CachePolicy = { freshMs: MINUTE, maxAgeMs: MINUTE };
const TIME_SENSITIVE_PATH = /^\/(iss|launches)(\/|$)/;
// 內容與現在的時刻無關，只有重新部署才會改變；加入頁面前先確認 loader 與元件都沒有用到現在的時間
const TIMELESS_POLICY: CachePolicy = { freshMs: 24 * 60 * MINUTE, maxAgeMs: 24 * 60 * MINUTE };
const TIMELESS_PATH =
  /^\/(lab|black-hole|wormhole|time-dilation|gravity|scale|exoplanets|developers|widgets|moon\/\d+)(\/|$)/;
// 重新產生失敗時，寧可用半小時內的內容，也不顯示錯誤頁
const ERROR_FALLBACK_MS = 30 * MINUTE;

// 只給 Cloudflare 看的快取時間，不會傳到瀏覽器；命中時 Cloudflare 直接回應，不執行 Worker
const EDGE_CACHE_CONTROL = "Cloudflare-CDN-Cache-Control";
// 等回應送出後才開始渲染；渲染是連續的運算，太早開始會讓訪客一起等
const REFRESH_DELAY_MS = 50;

// 需要登入的頁面，以及有自己的快取或流量限制的介面
const EXCLUDED_PATH = /^\/(login|dashboard|api|mcp)(\/|$)/;
const BIRTH_DATE_PATH = /^\/(birthday|constellations\/zodiac)(\/|$)/;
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

/** 這個請求的快取規則；不可快取時為 null */
function getPolicy(request: Request): CachePolicy | null {
  if (request.method !== "GET") {
    return null;
  }
  const { pathname, searchParams } = new URL(request.url);
  let path: string;
  try {
    // React Router 比對時會解碼且不分大小寫；換頁資料的網址以 .data 結尾
    path = decodeURIComponent(pathname)
      .toLowerCase()
      .replace(/\.data$/, "");
  } catch {
    return null;
  }
  path = stripLocalePrefix(path);
  // 網址裡有生日，不可留下；生日頁會把日期帶到太陽所在的星座
  if (BIRTH_DATE_PATH.test(path) && searchParams.has("date")) {
    return null;
  }
  if (EXCLUDED_PATH.test(path)) {
    return null;
  }
  if (TIME_SENSITIVE_PATH.test(path)) {
    return TIME_SENSITIVE_POLICY;
  }
  return TIMELESS_PATH.test(path) ? TIMELESS_POLICY : DEFAULT_POLICY;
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

async function store(
  cache: Pick<Cache, "put">,
  key: string,
  response: Response,
  { maxAgeMs }: CachePolicy,
) {
  const headers = new Headers(response.headers);
  headers.set(STORED_AT, String(Date.now()));
  headers.set(ORIGINAL_CACHE_CONTROL, headers.get("Cache-Control") ?? "");
  headers.set("Cache-Control", `public, max-age=${maxAgeMs / 1000}`);
  // 鍵已經區分 Markdown，不需要再依 Accept 分開
  headers.delete("Vary");
  headers.set(ORIGINAL_VARY, response.headers.get("Vary") ?? "");
  await cache.put(key, new Response(response.body, { headers }));
}

/** 還原成存入前的標頭 */
function restore(stored: Response): Response {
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
  // 存入時由 Cloudflare 加上的
  headers.delete("Last-Modified");
  return new Response(stored.body, { headers });
}

/** 告訴 Cloudflare 這份內容還能用多久；age 是在 Worker 的快取裡已經存放的時間，兩層合計不超過規則 */
function getEdgeCacheControl({ freshMs, maxAgeMs }: CachePolicy, age: number): string {
  const toSeconds = (ms: number) => Math.max(0, Math.round(ms / 1000));
  const fresh = toSeconds(freshMs - age);
  const directives = ["public", `max-age=${fresh}`];
  if (maxAgeMs > freshMs) {
    directives.push(
      `stale-while-revalidate=${toSeconds(maxAgeMs - age) - fresh}`,
      `stale-if-error=${toSeconds(ERROR_FALLBACK_MS - age) - fresh}`,
    );
  }
  return directives.join(", ");
}

/** 沒有標示時間的回應，Cloudflare 預設會存 2 小時，因此不可快取的都要明確標示 */
function withEdgeCache(response: Response, value: string): Response {
  const headers = new Headers(response.headers);
  headers.set(EDGE_CACHE_CONTROL, value);
  return new Response(response.body, { status: response.status, headers });
}

/** 行事曆、小工具等自己標示了公開時間的資源 */
function isPublicResource({ status, headers }: Response): boolean {
  return (
    status === 200 &&
    !headers.has("Set-Cookie") &&
    /\bpublic\b/.test(headers.get("Cache-Control") ?? "")
  );
}

/**
 * 公開頁面在短時間內重複使用同一份結果，不必每次渲染；渲染一頁的 CPU 時間多半超過 Workers 免費方案的上限。
 * 稍舊時先回應舊的，再於背景更新。快取沒有作用時直接渲染。
 *
 * 前面還有 Workers Cache（packages/infra/alchemy.run.ts），由 EDGE_CACHE_CONTROL 控制；那裡會依各瀏覽器的
 * Accept 分開存放，這一層只分 HTML 與 Markdown，換一種瀏覽器也不必重新渲染
 */
export async function serveWithPageCache(
  request: Request,
  { cache, buildId, render, waitUntil }: PageCacheOptions,
): Promise<Response> {
  const policy = getPolicy(request);
  if (!policy) {
    return withEdgeCache(await render(request), "no-store");
  }
  const key = getKey(request, buildId);
  const logError = (error: unknown) => console.error("Page cache failed", error);

  const stored = await cache?.match(key).catch(logError);
  const age = Date.now() - Number(stored?.headers.get(STORED_AT));
  if (cache && stored && age < policy.maxAgeMs) {
    if (age >= policy.freshMs) {
      const refresh = async () => {
        await new Promise((resolve) => setTimeout(resolve, REFRESH_DELAY_MS));
        const response = await render(request);
        if (canStore(response)) {
          await store(cache, key, response, policy);
        }
      };
      waitUntil(refresh().catch(logError));
    }
    return withEdgeCache(restore(stored), getEdgeCacheControl(policy, age));
  }

  const response = await render(request);
  if (!canStore(response)) {
    return isPublicResource(response) ? response : withEdgeCache(response, "no-store");
  }
  if (cache) {
    waitUntil(store(cache, key, response.clone(), policy).catch(logError));
  }
  return withEdgeCache(response, getEdgeCacheControl(policy, 0));
}
