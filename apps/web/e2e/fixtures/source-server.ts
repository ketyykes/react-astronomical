import { createServer, type ServerResponse } from "node:http";

// 發射資料、太空站軌道、極光、小行星與天氣的假來源，前兩者只保留會用到的欄位，
// 極光見 aurora-sources.ts，小行星見 asteroid-source.ts，天氣見 weather-source.ts。
// 發射資料的結構取自 Launch Library 2 的 /2.3.0/launches/upcoming/，軌道取自 wheretheiss.at 的 tles 與 TLE API。
// 由 Node.js 直接執行，不經過打包

interface LaunchOptions {
  id: string;
  net: Date;
  precision: string;
  status: string;
  rocket: string;
  mission: string | null;
  orbit?: string;
  provider: string;
  location: string;
}

const today = new Date();

/** 相對於今天（UTC）的日期，時刻固定 */
function getDate(days: number, hours = 0, minutes = 0, seconds = 0): Date {
  return new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() + days,
      hours,
      minutes,
      seconds,
    ),
  );
}

/** 幾個月後的月底，來源以此填寫只確定到月或季的項目 */
function getMonthEnd(months: number): Date {
  return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + months + 1, 0));
}

function createLaunch(options: LaunchOptions) {
  const { id, net, precision, status, rocket, mission, orbit, provider, location } = options;

  return {
    id,
    status: { abbrev: status },
    net: net.toISOString().replace(".000Z", "Z"),
    net_precision: { abbrev: precision },
    launch_service_provider: { name: provider },
    rocket: { configuration: { name: rocket } },
    mission: mission && {
      name: mission,
      // 沒有斷點的長網址，用來檢查窄螢幕的換行
      description: `Description of ${mission}: https://example.com/${"a".repeat(80)}`,
      orbit: orbit ? { abbrev: orbit } : null,
    },
    pad: { location: { name: location } },
  };
}

const quarterEnd = getMonthEnd(8 - (today.getUTCMonth() % 3));
const quarter = Math.floor(quarterEnd.getUTCMonth() / 3) + 1;

const launches = [
  createLaunch({
    id: "completed",
    net: new Date(today.getTime() - 60_000),
    precision: "SEC",
    status: "Success",
    rocket: "Electron",
    mission: "Already Launched",
    orbit: "LEO",
    provider: "Rocket Lab",
    location: "Rocket Lab Launch Complex 1, Mahia Peninsula, New Zealand",
  }),
  createLaunch({
    id: "next",
    net: getDate(2, 9, 44, 25),
    precision: "SEC",
    status: "Go",
    rocket: "Vega-C",
    mission: "IRIDE 1",
    orbit: "LEO",
    provider: "Avio S.p.A",
    location: "Guiana Space Centre, French Guiana",
  }),
  createLaunch({
    id: "exact",
    net: getDate(3, 17, 38),
    precision: "MIN",
    status: "Go",
    rocket: "Falcon 9",
    mission: "Starlink Group 15-19",
    orbit: "LEO",
    provider: "SpaceX",
    location: "Vandenberg SFB, CA, USA",
  }),
  createLaunch({
    id: "hour",
    net: getDate(4, 14),
    precision: "HR",
    status: "TBC",
    rocket: "Long March 12",
    mission: "SatNet LEO Group TBD?",
    orbit: "SSO",
    provider: "China Aerospace Science and Technology Corporation",
    location: "Wenchang Space Launch Site, People's Republic of China",
  }),
  createLaunch({
    id: "day",
    net: getDate(5),
    precision: "DAY",
    status: "TBD",
    rocket: "H3-22",
    mission: "QZS-7 & others",
    orbit: "GTO",
    provider: "Mitsubishi Heavy Industries",
    location: "Tanegashima Space Center, Japan",
  }),
  createLaunch({
    id: "month",
    net: getMonthEnd(2),
    precision: "M",
    status: "TBD",
    rocket: "Ariane 62",
    mission: "Metop-SG B1",
    orbit: "SSO",
    provider: "Arianespace",
    location: "Guiana Space Centre, French Guiana",
  }),
  createLaunch({
    id: "quarter",
    net: quarterEnd,
    precision: `Q${quarter}`,
    status: "TBD",
    rocket: "Electron",
    mission: "Aspera",
    orbit: "LEO",
    provider: "Rocket Lab",
    location: "Rocket Lab Launch Complex 1, Mahia Peninsula, New Zealand",
  }),
  // 沒有任務資料，狀態與發射場也不在翻譯清單內
  createLaunch({
    id: "unknown",
    net: getMonthEnd(23 - today.getUTCMonth()),
    precision: "Y",
    status: "Scrubbed",
    rocket: "Terran R",
    mission: null,
    provider: "Relativity Space",
    location: "Unlisted Launch Site, Somewhere",
  }),
];

// 2026-12-27 與 30 日的真實根數，只將根數時間換成今天零時與昨天 14 時（UTC），避免超過期限而無法預報
const ISS_LINE1 = "1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991";
const ISS_LINE2 = "2 25544  51.6322  67.3895 0006565 170.3643 189.7473 15.50007816601598";
const TIANGONG_LINE1 = "1 54216U 22143A   26363.57267632  .00005516  00000+0  71589-4 0  9998";
const TIANGONG_LINE2 = "2 54216  41.4679 214.6157 0006294 167.2380 192.8619 15.59514340309189";

function createOrbit(line1: string, line2: string, date: Date) {
  // 根數時間是兩位數年份加上當年第幾天，1 月 1 日為第 1 天
  const year = date.getUTCFullYear();
  const day = (date.getTime() - Date.UTC(year, 0, 0)) / 86_400_000;
  const epoch = `${year % 100}${day.toFixed(8).padStart(12, "0")}`;
  const body = line1.replace(/26\d{3}\.\d{8}/, epoch).slice(0, -1);

  // 行末的檢查碼：前面的數字相加（減號算 1）後取個位數
  const digits = body.replaceAll("-", "1").replaceAll(/\D/g, "");
  const checksum = [...digits].reduce((sum, digit) => sum + Number(digit), 0) % 10;
  return { line1: `${body}${checksum}`, line2 };
}

// Node.js 直接執行時需要副檔名，但 TypeScript 不允許匯入 .ts，因此以網址動態載入
const auroraSourcesUrl = new URL("./aurora-sources.ts", import.meta.url).href;
const {
  createAlerts,
  createAuroraMap,
  createKpForecast,
  createNowcast,
  createOutlook,
}: typeof import("./aurora-sources") = await import(auroraSourcesUrl);
const AURORA_JSON_SOURCES: Record<string, (now: Date) => unknown> = {
  "/aurora-kp": createKpForecast,
  "/aurora-map": (now) => createAuroraMap(now),
  "/aurora-nowcast": createNowcast,
  "/aurora-alerts": createAlerts,
};
const asteroidSourceUrl = new URL("./asteroid-source.ts", import.meta.url).href;
const { createApproachResponse }: typeof import("./asteroid-source") = await import(
  asteroidSourceUrl
);
const weatherSourceUrl = new URL("./weather-source.ts", import.meta.url).href;
const { createWeather }: typeof import("./weather-source") = await import(weatherSourceUrl);

/** 極光資料每次請求都以現在的時間產生，測試執行再久也不會過舊 */
function respondAurora(url: string | undefined, response: ServerResponse) {
  const now = new Date();
  if (url === "/aurora-outlook") {
    response.writeHead(200, { "Content-Type": "text/plain" }).end(createOutlook(now));
    return true;
  }
  const createBody = AURORA_JSON_SOURCES[url ?? ""];
  if (!createBody) return false;
  response
    .writeHead(200, { "Content-Type": "application/json" })
    .end(JSON.stringify(createBody(now)));
  return true;
}

createServer((request, response) => {
  // 模擬來源超過使用上限
  if (request.url?.startsWith("/unavailable")) {
    response.writeHead(429).end();
    return;
  }
  if (respondAurora(request.url, response)) {
    return;
  }
  response.writeHead(200, { "Content-Type": "application/json" });
  if (request.url === "/iss-tle") {
    response.end(JSON.stringify(createOrbit(ISS_LINE1, ISS_LINE2, getDate(0))));
    return;
  }
  if (request.url === "/tiangong-tle") {
    response.end(JSON.stringify(createOrbit(TIANGONG_LINE1, TIANGONG_LINE2, getDate(-1, 14))));
    return;
  }
  if (request.url === "/asteroids") {
    response.end(JSON.stringify(createApproachResponse(new Date())));
    return;
  }
  if (request.url?.startsWith("/weather")) {
    const { url } = request;
    // 洛杉磯的回應很慢，超過網站願意等待的時間；它排在城市清單最後，findCity 不會選到
    const delay = url.includes("lat=34.05") ? 8000 : 0;
    setTimeout(() => {
      response.end(JSON.stringify(createWeather(new Date(), url.includes("lat=35.68"))));
    }, delay);
    return;
  }
  response.end(JSON.stringify({ count: launches.length, results: launches }));
}).listen(Number(process.env.PORT));
