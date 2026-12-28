// 渲染時只會讀取這幾項；啟動階段不能建立 AbortController
const IDLE_SIGNAL = { aborted: false, addEventListener() {}, removeEventListener() {} };

/**
 * 啟動時先渲染幾頁。程式第一次執行要花數倍時間編譯，放在啟動階段（額度 1 秒）做完，
 * 新的執行個體才不會在第一個請求就超過 CPU 額度而回 503。
 *
 * 啟動階段不能使用計時器，渲染期間換成不會執行的替代品，回傳的函式負責還原，處理請求前一定要先呼叫。
 * 這裡不等待結果，失敗也不影響啟動。此時的時鐘固定在 1970 年，不要渲染會保留資料的頁面（例如發射與極光）；
 * 首頁的雲量預報在這時一定取得失敗，只會略過那一句
 */
export function warmUp(paths: string[], render: (path: string) => Promise<Response>): () => void {
  const { setTimeout } = globalThis;
  const { timeout } = AbortSignal;
  globalThis.setTimeout = (() => 0) as unknown as typeof setTimeout;
  AbortSignal.timeout = () => IDLE_SIGNAL as unknown as AbortSignal;

  renderAll(paths, render).catch((error: unknown) => console.warn("Warm-up skipped", error));

  return () => {
    globalThis.setTimeout = setTimeout;
    AbortSignal.timeout = timeout;
  };
}

async function renderAll(paths: string[], render: (path: string) => Promise<Response>) {
  for (const path of paths) {
    const { body } = await render(path);
    // 啟動階段不能用 response.text()，直接讀完串流
    const reader = body?.getReader();
    while (reader && !(await reader.read()).done);
  }
}
