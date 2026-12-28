/** 從 Accept 取得每種類型的權重，沒有寫 q 時為 1 */
function parseAccept(accept: string) {
  const entries = accept.split(",").map((item): [string, number] => {
    const [type, ...params] = item.split(";").map((part) => part.trim().toLowerCase());
    const quality = params.find((param) => param.startsWith("q="));
    return [type, quality ? Number(quality.slice(2)) : 1];
  });
  return new Map(entries);
}

/** 請求是否要 Markdown：網址有 format=md，或 Accept 明確列出 text/markdown 且權重不低於 text/html */
export function prefersMarkdown(request: Request) {
  if (new URL(request.url).searchParams.get("format") === "md") return true;

  const qualities = parseAccept(request.headers.get("Accept") ?? "");
  const markdown = qualities.get("text/markdown") ?? 0;
  const html = qualities.get("text/html") ?? qualities.get("text/*") ?? qualities.get("*/*") ?? 0;
  return markdown > 0 && markdown >= html;
}
