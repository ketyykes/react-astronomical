import { NodeHtmlMarkdown, type TranslatorConfigObject } from "node-html-markdown";

// 圖形、裝飾圖片、導覽與只有在瀏覽器裡才能操作的元素；aria-hidden 的內容旁邊都有給輔助科技的靜態文字
const SKIPPED_ELEMENTS =
  "[data-md-skip], [aria-hidden=true], [role=img], script, style, form, nav, svg, canvas, button, input, img[alt='']";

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

type Translator = Extract<TranslatorConfigObject[string], (...args: never[]) => unknown>;
// 套件的型別同時包含瀏覽器的 DOM，實際上一律是 node-html-parser 的元素
type ParsedElement = Extract<Parameters<Translator>[0]["node"], { rawTagName: string }>;

/** 標題、說明、網址與取得時間；錯誤頁沒有標題等資料時回傳空字串 */
function getFrontMatter(head: ParsedElement, pageUrl: string, now: Date) {
  const title = head.querySelector("title")?.text;
  if (!title) return "";

  // 保留城市、月份等參數，引用時打開的網頁才會是同一份內容
  const url = new URL(pageUrl);
  url.searchParams.delete("format");
  const fields = {
    title,
    description: head.querySelector('meta[name="description"]')?.getAttribute("content"),
    url: url.href,
  };
  const lines = Object.entries(fields)
    .filter(([, value]) => value)
    // JSON 字串也是合法的 YAML 字串
    .map(([name, value]) => `${name}: ${JSON.stringify(value)}`);

  // 內文有「此刻」等隨時間改變的數值，標示取得時間，精確到秒
  const retrieved = `retrieved: "${now.toISOString().slice(0, 19)}Z"`;
  return ["---", ...lines, retrieved, "---"].join("\n");
}

/** 移除不需要的元素，並把只靠版面樣式區分的內容改成 Markdown 看得出來的結構 */
function prepareContent(main: ParsedElement, pageUrl: string) {
  for (const element of main.querySelectorAll(SKIPPED_ELEMENTS)) {
    element.remove();
  }

  for (const link of main.querySelectorAll("a[href]")) {
    const url = new URL(link.getAttribute("href")!, pageUrl);
    // 有些連結會保留目前網址的查詢參數
    if (url.origin === new URL(pageUrl).origin) url.searchParams.delete("format");
    link.setAttribute("href", url.href);
  }

  for (const image of main.querySelectorAll("img[src]")) {
    image.setAttribute("src", new URL(image.getAttribute("src")!, pageUrl).href);
  }

  // 名稱與數值的清單改為項目符號，每組都包在一個 div 裡
  for (const group of main.querySelectorAll("dl > *")) {
    group.tagName = "li";
    group.parentNode.tagName = "ul";
  }

  // 清單項目裡有標題時，內容是一個小節，不當成項目符號
  for (const heading of main.querySelectorAll("li h2, li h3")) {
    const item = heading.closest("li");
    // 同一個項目有多個標題時，前一輪已經改過
    if (!item) continue;
    item.tagName = "div";
    item.parentNode.tagName = "div";
  }
}

/** 把已渲染完成的整頁 HTML 轉成 Markdown，只保留 main 的內容 */
export function convertToMarkdown(html: string, pageUrl: string, now: Date) {
  const head = html.slice(html.indexOf("<head"), html.indexOf("</head>"));
  const main = html
    .slice(html.indexOf("<main"), html.indexOf("</main>"))
    // 以樣式換行的 span 前面沒有空白，轉成文字會和前一段黏在一起
    .replace(/<span [^>]*class="(?:[^"]* )?block[ "]/g, " $&")
    // 樣式名稱與圖形占了大半內容，解析前先移除可省下約四成的轉換時間；巢狀的外層圖形留給 SKIPPED_ELEMENTS
    .replace(/ class="[^"]*"/g, "")
    .replace(/<svg(?:(?!<svg)[\s\S])*?<\/svg>/g, "");

  const markdown = NodeHtmlMarkdown.translate(
    `${head}</head>${main}</main>`,
    {
      blockElements: ["summary"],
      // 套件預設值會跳脫句中的「687. 」，改成只處理開頭的編號
      lineStartEscape: [/^(\s*?)((?:\+\s)|(?:[=>-])|(?:#{1,6}\s))|^(\d+)(\.\s)/gm, "$1$3\\$2$4"],
      // 內文的小於符號不可被當成 HTML 標籤
      textReplace: [[/</g, "\\<"]],
      useInlineLinks: false,
    },
    {
      head: ({ node }) => ({
        ignore: false,
        content: getFrontMatter(node as ParsedElement, pageUrl, now),
        surroundingNewlines: 2,
      }),
      main: ({ node }) => {
        prepareContent(node as ParsedElement, pageUrl);
        return {};
      },
      dt: { surroundingNewlines: false, prefix: "**", postfix: "**: " },
      dd: { surroundingNewlines: false },
    },
  );
  // 相鄰的連結之間補空白
  return `${markdown.replaceAll(")[", ") [")}\n`;
}
