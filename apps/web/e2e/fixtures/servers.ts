// 使用獨立的 port，避免與 `pnpm dev` 的 5173 衝突；同時執行多份測試時以 E2E_PORT 錯開（會用到連續三個 port）
export const WEB_PORT = Number(process.env.E2E_PORT ?? 5174);
export const SOURCE_PORT = WEB_PORT + 1;
export const NO_SOURCES_WEB_PORT = WEB_PORT + 2;

export const WEB_URL = `http://localhost:${WEB_PORT}`;
export const LAUNCH_SOURCE_URL = `http://localhost:${SOURCE_PORT}`;
export const ISS_SOURCE_URL = `${LAUNCH_SOURCE_URL}/iss-tle`;
export const TIANGONG_SOURCE_URL = `${LAUNCH_SOURCE_URL}/tiangong-tle`;
export const AURORA_SOURCE_URLS = {
  AURORA_KP_URL: `${LAUNCH_SOURCE_URL}/aurora-kp`,
  AURORA_MAP_URL: `${LAUNCH_SOURCE_URL}/aurora-map`,
  AURORA_OUTLOOK_URL: `${LAUNCH_SOURCE_URL}/aurora-outlook`,
  AURORA_NOWCAST_URL: `${LAUNCH_SOURCE_URL}/aurora-nowcast`,
  AURORA_ALERTS_URL: `${LAUNCH_SOURCE_URL}/aurora-alerts`,
};
export const ASTEROID_SOURCE_URL = `${LAUNCH_SOURCE_URL}/asteroids`;
export const WEATHER_SOURCE_URL = `${LAUNCH_SOURCE_URL}/weather`;
export const UNAVAILABLE_SOURCE_URL = `${LAUNCH_SOURCE_URL}/unavailable`;
/** 發射資料、太空站軌道、極光、小行星與天氣來源都失效的前端；資料快取在伺服器的記憶體，無法在同一個伺服器切換 */
export const NO_SOURCES_WEB_URL = `http://localhost:${NO_SOURCES_WEB_PORT}`;
