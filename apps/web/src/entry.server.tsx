import { isbot } from "isbot";
import { renderToReadableStream } from "react-dom/server";
import { I18nextProvider } from "react-i18next";
import type { EntryContext, RouterContextProvider } from "react-router";
import { ServerRouter } from "react-router";

import { getI18nInstance } from "./i18n/middleware";
import { convertToMarkdown } from "./lib/markdown.server";
import { prefersMarkdown } from "./lib/prefers-markdown";

export const streamTimeout = 5_000;

export default async function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  loadContext: RouterContextProvider,
) {
  // 同一個網址依 Accept 回傳 HTML 或 Markdown，快取要分開存
  responseHeaders.append("Vary", "Accept");
  // 頁面含有「現在」的數值；沒有這個標頭時，按上一頁可能直接用舊的 HTML，把當時的數值當成現在
  if (!responseHeaders.has("Cache-Control")) {
    responseHeaders.set("Cache-Control", "no-store");
  }

  // https://httpwg.org/specs/rfc9110.html#HEAD
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders,
    });
  }

  let shellRendered = false;
  let userAgent = request.headers.get("user-agent");
  const wantsMarkdown = prefersMarkdown(request);

  const body = await renderToReadableStream(
    <I18nextProvider i18n={getI18nInstance(loadContext)}>
      <ServerRouter context={routerContext} url={request.url} />
    </I18nextProvider>,
    {
      signal: AbortSignal.timeout(streamTimeout + 1000),
      onError(error: unknown) {
        responseStatusCode = 500;
        // Log streaming rendering errors from inside the shell. Don't log
        // errors encountered during initial shell rendering since they'll
        // reject and get logged in handleDocumentRequest.
        if (shellRendered) {
          console.error(error);
        }
      },
    },
  );
  shellRendered = true;

  // Ensure requests from bots and SPA Mode renders wait for all content to load before responding
  // https://react.dev/reference/react-dom/server/renderToPipeableStream#waiting-for-all-content-to-load-for-crawlers-and-static-generation
  if ((userAgent && isbot(userAgent)) || routerContext.isSpaMode || wantsMarkdown) {
    await body.allReady;
  }

  if (wantsMarkdown) {
    const html = await new Response(body).text();
    responseHeaders.set("Content-Type", "text/markdown; charset=utf-8");
    // 內容與網頁相同，避免搜尋引擎重複收錄
    responseHeaders.set("X-Robots-Tag", "noindex");
    return new Response(convertToMarkdown(html, request.url, new Date()), {
      headers: responseHeaders,
      status: responseStatusCode,
    });
  }

  responseHeaders.set("Content-Type", "text/html");
  return new Response(body, {
    headers: responseHeaders,
    status: responseStatusCode,
  });
}
