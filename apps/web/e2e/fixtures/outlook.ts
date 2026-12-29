/** 頁面開頭的結論，從 data-testid="outlook" 的區塊取出 */
export function getOutlookHtml(html: string): string {
  const outlook = html.slice(html.indexOf('data-testid="outlook"'));
  return outlook.slice(0, outlook.indexOf("</div>"));
}

/** 結論與各段文字，去除標籤與 React 的註解節點；沒有結論時只有說明 */
export function getOutlook(html: string): string[] {
  return [...getOutlookHtml(html).matchAll(/<p[^>]*>(.*?)<\/p>/gs)].map(([, text]) =>
    text.replace(/<!--.*?-->|<[^>]+>/gs, ""),
  );
}
