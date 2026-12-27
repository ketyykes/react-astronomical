import { createServer } from "node:http";

// 發射資料的假來源，欄位結構取自 Launch Library 2 的 /2.3.0/launches/upcoming/，只保留會用到的欄位。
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
    name: `${rocket} | ${mission ?? "Unknown Payload"}`,
    status: { abbrev: status },
    net: net.toISOString().replace(".000Z", "Z"),
    net_precision: { abbrev: precision },
    launch_service_provider: { name: provider },
    rocket: { configuration: { full_name: rocket } },
    mission: mission && {
      name: mission,
      description: `Description of ${mission}.`,
      orbit: orbit ? { abbrev: orbit } : null,
    },
    pad: { name: "Launch Pad", country: null, location: { name: location } },
    webcast_live: false,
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
    rocket: "Falcon 9 Block 5",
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

createServer((request, response) => {
  // 模擬來源超過使用上限
  if (request.url === "/unavailable") {
    response.writeHead(429).end();
    return;
  }
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ count: launches.length, results: launches }));
}).listen(Number(process.env.PORT));
