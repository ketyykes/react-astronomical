// 網站忙不過來時通常只有單次請求失敗，稍等再試就會成功
const RETRY_DELAYS_MS = [300, 900];

/** 換頁讀取資料時，伺服器回 503 就自動重試；會改變資料的請求不重送 */
export async function retryFetch(request: Request, delays = RETRY_DELAYS_MS): Promise<Response> {
  let response = await fetch(request);
  if (request.method !== "GET") {
    return response;
  }
  for (const delay of delays) {
    if (response.status !== 503) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
    response = await fetch(request);
  }
  return response;
}
