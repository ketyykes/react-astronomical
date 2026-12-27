// 使用獨立的 port，避免與 `pnpm dev` 的 5173 衝突；同時執行多份測試時以 E2E_PORT 錯開（會用到連續三個 port）
export const WEB_PORT = Number(process.env.E2E_PORT ?? 5174);
export const LAUNCH_SOURCE_PORT = WEB_PORT + 1;
export const NO_LAUNCHES_WEB_PORT = WEB_PORT + 2;

export const WEB_URL = `http://localhost:${WEB_PORT}`;
export const LAUNCH_SOURCE_URL = `http://localhost:${LAUNCH_SOURCE_PORT}`;
/** 發射資料來源失效的前端；資料快取在伺服器的記憶體，無法在同一個伺服器切換 */
export const NO_LAUNCHES_WEB_URL = `http://localhost:${NO_LAUNCHES_WEB_PORT}`;
