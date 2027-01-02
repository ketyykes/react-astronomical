// 重新產生各公開頁面的社群分享圖 public/og/<頁面>.<語系>.jpg
// 修改版型、頁面圖形或 locales/<語系>/share.ts 後執行：node apps/web/scripts/generate-share-images.ts
// 只重新產生部分頁面時列出路徑，其他圖不變：node apps/web/scripts/generate-share-images.ts /birthday
// 需要 Playwright 的 Chromium 與系統內建的中文黑體（目前的圖使用文泉驛正黑，macOS 會改用蘋方）。
// 會占用 E2E_PORT（預設 5174）起的兩個 port，不可與端對端測試同時執行
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { chromium, type Page } from "@playwright/test";
import { createServer, runnerImport } from "vite";

// 台北深夜，雙子座升到高處、月亮是眉月；換時刻後要重新檢查每張圖
const FIXED_TIME = Date.parse("2026-12-12T15:00:00Z");
const MAX_BYTES = 90 * 1024;
const QUALITIES = [92, 88, 84, 80, 75, 70];

const root = fileURLToPath(new URL("..", import.meta.url));
const outputDir = new URL("../public/og/", import.meta.url);

type SitePages = typeof import("../src/lib/site-pages");
type PagePath = SitePages["PUBLIC_PAGES"][number]["path"];

interface Figure {
  // 圖形所在的頁面，預設為分享圖對應的頁面
  source?: string;
  // 取出圖形前的操作，例如切換到要呈現的狀態
  prepare?: (page: Page) => Promise<void>;
  // 填滿右側到圖的邊緣，預設為留白置中
  isFullBleed?: boolean;
  // 在瀏覽器內執行，回傳圖形的 HTML；會過期的文字要在這裡移除
  render: () => string;
}

/** 球體畫在畫布上，無法直接取出 HTML，先換成截圖 */
async function replaceGlobe(page: Page) {
  const stage = page.getByRole("application");
  await stage.locator("canvas").waitFor();
  await stage.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)),
  );
  const image = (await stage.screenshot()).toString("base64");
  await stage.evaluate((el, data) => {
    el.outerHTML = `<img data-globe src="data:image/png;base64,${data}" alt="" class="size-full" />`;
  }, image);
}

function getGlobeImage() {
  return document.querySelector("[data-globe]")!.outerHTML;
}

/** 圖上的行星畫在畫布上，調整成分享圖的比例、放大文字後換成截圖 */
async function replaceExoplanetChart(page: Page) {
  const zoom = 1.6;
  const stage = page.getByRole("application");
  await stage.locator("canvas").waitFor();
  await stage.evaluate((el, ratio) => {
    // 畫布依 devicePixelRatio 決定解析度，放大後才不會模糊
    Object.defineProperty(window, "devicePixelRatio", { value: ratio });
    // 最後一個記號是選取的行星
    el.lastElementChild!.remove();
    // 截圖固定在左上角，內容不受頁面版面影響
    Object.assign(el.style, {
      position: "fixed",
      inset: "0 auto auto 0",
      zIndex: "50",
      width: `${580 / ratio}px`,
      height: `${630 / ratio}px`,
      aspectRatio: "auto",
      border: "none",
      zoom: String(ratio),
    });
  }, zoom);
  // 等畫布依新的大小重畫
  await page.waitForTimeout(500);
  const image = (await stage.screenshot()).toString("base64");
  await stage.evaluate((el, data) => {
    el.outerHTML = `<img data-chart src="data:image/png;base64,${data}" alt="" class="size-full" />`;
  }, image);
}

/** 太空站現在的位置與軌跡 */
const STATION_MAP: Figure = {
  isFullBleed: true,
  render: () => {
    const map = document.querySelector('[data-testid="iss-marker"]')!.closest("svg")!;
    map.setAttribute("class", "size-full");
    map.setAttribute("preserveAspectRatio", "xMidYMid slice");
    return map.outerHTML;
  },
};

const FIGURES: Record<PagePath, Figure> = {
  "/": {
    render: () => document.querySelector("main figure svg")!.outerHTML,
  },
  "/sky": {
    // 夏天的晚上，和首頁的冬季星空不同
    source: "/sky?date=2027-08-02&time=22%3A00",
    render: () => document.querySelector("main figure svg")!.outerHTML,
  },
  "/stargazing": {
    // 台北這時已是深夜，改用剛天黑的倫敦，三晚上下排列
    source: "/stargazing?city=london",
    isFullBleed: true,
    render: () => {
      const charts = [...document.querySelectorAll('[data-testid="stargazing-night"] svg')].map(
        ({ parentElement }) => parentElement!.outerHTML,
      );
      return `<div class="flex h-full flex-col justify-between py-5 pr-5 pl-2" style="zoom: 1.35">${charts.join("")}</div>`;
    },
  },
  "/stargazing/taiwan": {
    // 雲量與排列每天不同，固定放六個地點的名稱與所在地
    render: () => {
      const names =
        /^(合歡山|小風口|塔塔加|小笠原山|龍磐公園|擎天崗|拉拉山|Xiaofengkou|Tataka|Ogasawara Mountain|Longpan Park|Qingtiangang|Lalashan)$/;
      const items = [...document.querySelectorAll('[data-testid="spots"] li')].filter((item) =>
        names.test(item.querySelector("h3")!.textContent!),
      );
      if (items.length !== 6) throw new Error(`Expected 6 spots, found ${items.length}`);
      items.sort((a, b) => a.textContent!.localeCompare(b.textContent!));
      const rows = items.map((item) => {
        const name = item.querySelector("h3")!.textContent;
        const place = item.querySelector("h3 + p span")!.textContent;
        return `<li class="flex flex-1 items-center justify-between gap-6 border-b text-3xl font-bold">${name}<span class="text-2xl font-normal text-muted-foreground">${place}</span></li>`;
      });
      return `<ul class="flex h-full flex-col border-t">${rows.join("")}</ul>`;
    },
  },
  "/constellations": {
    // 列表頁沒有大圖，改用獵戶座的放大星圖
    source: "/constellations/ori",
    render: () => document.querySelector("main figure svg")!.outerHTML,
  },
  "/constellations/zodiac": {
    render: () => {
      const ring = document.querySelector("main figure svg")!;
      ring.setAttribute("class", "size-full");
      return ring.outerHTML;
    },
  },
  "/milky-way": {
    isFullBleed: true,
    render: () => {
      const chart = document.querySelector('[data-testid="visible"]')!.closest("svg")!;
      // 圖的欄位是直的，改用手機的方向：日期往下、時刻往右
      const group = chart.querySelector("g")!;
      group.classList.remove(...[...group.classList].filter((name) => name.startsWith("sm:")));
      return chart.outerHTML;
    },
  },
  "/calendar": {
    // 清單頁沒有大圖，改畫一整年每一天的月相，一列是一個月
    source: "/calendar/2027",
    isFullBleed: true,
    render: () => {
      const day = 86_400_000;
      const lunation = 29.530588 * day;
      // 2027 年第一次新月
      const newMoon = Date.parse("2027-01-07T20:24:00Z");
      const start = Date.UTC(2027, 0, 1);
      const discs = Array.from({ length: 365 }, (_, index) => {
        const date = new Date(start + index * day);
        const age = ((((date.getTime() - newMoon) / lunation) % 1) + 1) % 1;
        // 畫法與 MoonDisc 相同：盈月亮在右側，明暗界線是半個橢圓
        const cosine = Math.cos(age * 2 * Math.PI);
        const terminator = `A${Math.abs(cosine).toFixed(3)} 1 0 0 ${cosine > 0 ? 0 : 1} 0 -1`;
        const mirror = age > 0.5 ? " scale(-1 1)" : "";
        const x = date.getUTCDate() * 18 - 9;
        const y = date.getUTCMonth() * 48 + 24;
        return `<g transform="translate(${x} ${y}) scale(7.5)">
          <circle r="1" class="fill-constellation/30" />
          <path d="M0-1A1 1 0 0 1 0 1${terminator}" transform="rotate(0)${mirror}" class="fill-moon" />
        </g>`;
      });
      return `<svg viewBox="-11 -27 580 630" class="size-full bg-sky">${discs.join("")}</svg>`;
    },
  },
  "/eclipses": {
    source: "/eclipses/total-solar-eclipse-2027-08-02",
    isFullBleed: true,
    render: () => {
      const scene = document.querySelector('[data-testid="corona"]')!.closest("svg")!;
      scene.setAttribute("viewBox", "-1.9 -1.9 3.8 3.8");
      return `<div class="relative size-full bg-sky">${scene.outerHTML}</div>`;
    },
  },
  "/meteor-showers": {
    // 首頁的星圖放大到雙子座，再疊上首頁天象清單的流星圖示
    source: "/",
    isFullBleed: true,
    render: () => {
      const chart = document.querySelector("main figure svg")!;
      const meteors = [...document.querySelectorAll("main li svg")].find(
        (glyph) => glyph.querySelectorAll("path.fill-star").length > 3,
      )!;
      chart.querySelectorAll("text").forEach((text) => text.remove());
      // 星點與流星原本是給小圖看的，放大後要畫細一點
      chart.querySelectorAll("[stroke-linecap] path").forEach((stars) => {
        stars.setAttribute("stroke-width", String(Number(stars.getAttribute("stroke-width")) / 2));
      });
      meteors.querySelectorAll("path").forEach((meteor) => {
        meteor.setAttribute("transform", `${meteor.getAttribute("transform")} scale(1 0.25)`);
      });
      // 雙子座流星雨的輻射點在北河二旁邊
      const radiant = { x: -35, y: -13 };
      chart.setAttribute("viewBox", `${radiant.x - 40} ${radiant.y - 40} 80 80`);
      chart.setAttribute("preserveAspectRatio", "xMidYMid slice");
      chart.setAttribute("class", "size-full bg-sky");
      chart.insertAdjacentHTML(
        "beforeend",
        `<g transform="translate(${radiant.x} ${radiant.y}) scale(3.2)">${meteors.innerHTML}</g>`,
      );
      return chart.outerHTML;
    },
  },
  "/aurora": {
    render: () => document.querySelector("[data-probability]")!.closest("svg")!.outerHTML,
  },
  "/moon": {
    render: () => {
      const disc = document.querySelector('main figure [data-testid="moon-lit"]')!.closest("svg")!;
      disc.setAttribute("class", "size-full");
      return disc.outerHTML;
    },
  },
  "/sun": {
    // 台北這時是深夜，改用上午 10 點的紐約，太陽在天上
    source: "/sun?city=new-york",
    render: () => {
      const chart = document.querySelector("main figure svg")!;
      for (const text of chart.querySelectorAll("text")) {
        // 只留「日出」「日落」與日期，時刻會過期
        text.textContent = text.textContent.replace(/ \d{2}:\d{2}$/, "");
      }
      return chart.outerHTML;
    },
  },
  "/sun/taiwan": {
    // 元旦的阿里山，由玉山主峰到太陽出現的地方
    source: "/sun/taiwan/alishan?date=2027-01-01",
    isFullBleed: true,
    render: () => {
      const chart = document.querySelector("main figure svg")!;
      const { height } = (chart as SVGSVGElement).viewBox.baseVal;
      chart.querySelectorAll("circle").forEach((sun) => sun.setAttribute("r", "4"));
      // 沒有山名，不留標示山頂的短線
      chart.querySelectorAll("line").forEach((line) => line.remove());
      // 圖比分享圖的欄位扁，上方多留一些天空
      chart.setAttribute("viewBox", `28 ${height - 152} 140 152`);
      chart.setAttribute("preserveAspectRatio", "xMidYMax slice");
      chart.setAttribute("class", "size-full bg-sky");
      return chart.outerHTML;
    },
  },
  "/sun/street-sunsets": {
    isFullBleed: true,
    render: () =>
      `<div class="relative size-full"><img src="/sun/street.webp" alt="" class="absolute inset-0 size-full object-cover" /></div>`,
  },
  "/moon-landings": { prepare: replaceGlobe, render: getGlobeImage },
  "/planets": {
    render: () => {
      // 七顆行星的清單在前，後面是行星天象
      const items = [...document.querySelectorAll("main li:has(svg circle):has(h3)")].slice(0, 7);
      const rows = items.map((item) => {
        const glyph = item.querySelector("svg")!;
        glyph.setAttribute("class", "size-18");
        const name = item.querySelector("h3")!.textContent;
        return `<li class="flex flex-1 items-center gap-8 text-3xl">${glyph.outerHTML}${name}</li>`;
      });
      return `<ul class="ml-auto flex h-full w-115 flex-col divide-y border-y">${rows.join("")}</ul>`;
    },
  },
  "/solar-system": {
    render: () => {
      const map = document.querySelector('[data-testid="orbit-neptune"]')!.closest("svg")!;
      return map.outerHTML;
    },
  },
  "/asteroids": {
    // 名單會過期，改用阿波菲斯的比例圖，放大到地球與同步衛星軌道，月球在圖外
    isFullBleed: true,
    render: () => {
      const figure = document.querySelector('[data-body="apophis"]')!.closest("svg")!;
      figure.setAttribute("viewBox", "-54 -58.7 108 117.3");
      figure.setAttribute("class", "size-full bg-sky");
      // 拉到文字標示的線
      figure.querySelector("g")!.remove();
      return figure.outerHTML;
    },
  },
  "/exoplanets": {
    prepare: replaceExoplanetChart,
    isFullBleed: true,
    render: () => document.querySelector("[data-chart]")!.outerHTML,
  },
  "/iss": STATION_MAP,
  "/iss/tiangong": STATION_MAP,
  "/launches": {
    // 發射頁沒有圖形，沿用星圖的畫法畫出從地面到軌道的路徑
    render: () => `
      <svg viewBox="-103 -103 206 206" class="size-full fill-none">
        <clipPath id="plate"><circle r="100" /></clipPath>
        <circle r="100" class="fill-sky" />
        <g clip-path="url(#plate)">
          <circle cy="205" r="150" class="fill-constellation/30 stroke-foreground" />
          <circle cy="205" r="238" stroke-dasharray="3 3" class="stroke-constellation" />
          <path d="M-45 62C-45 5 -20 -33 40 -29.6" stroke-width="2" class="stroke-primary" />
        </g>
        <circle cx="-45" cy="62" r="3" class="fill-primary" />
        <path d="M0 0L-10 -4L-7.5 0L-10 4Z" transform="translate(46 -28.6) rotate(11)" class="fill-primary" />
        <circle r="100" class="stroke-foreground" />
      </svg>`,
  },
  "/probes": {
    render: () => document.querySelector("main figure svg")!.outerHTML,
  },
  "/history": {
    // 清單頁沒有圖形，列出幾件大事的日期，標出首次登月
    render: () => {
      const ids = [
        "gagarin",
        "hubble-launch",
        "apollo-11-landing",
        "voyager-1-launch",
        "sputnik-1",
        "apollo-8-earthrise",
      ];
      const rows = ids.map((id) => {
        const date = document.querySelector(`#${id} time`)!.getAttribute("datetime")!;
        const [year, month, day] = date.split("-").map(Number);
        const color = id === "apollo-11-landing" ? "text-primary" : "";
        return `<li class="flex flex-1 items-center justify-between tabular-nums ${color}">
          <span class="text-5xl">${month}/${day}</span><span class="text-3xl">${year}</span>
        </li>`;
      });
      return `<ul class="ml-auto flex h-full w-115 flex-col divide-y border-y">${rows.join("")}</ul>`;
    },
  },
  "/mars": {
    // 切到下一個出發窗口，畫面會多出飛往火星的軌道
    prepare: async (page) => {
      await page.locator("main button[type=button] .tabular-nums").last().click();
      await page.getByTestId("transfer-orbit").waitFor();
    },
    render: () => {
      const map = document.querySelector('[data-testid="transfer-orbit"]')!.closest("svg")!;
      // 每組標示的最後一個是當天的距離
      map.querySelectorAll("g > text:last-child").forEach((text) => text.remove());
      return map.outerHTML;
    },
  },
  "/mars-landings": { prepare: replaceGlobe, render: getGlobeImage },
  "/lab": {
    isFullBleed: true,
    render: () => {
      // 只取蟲洞與時鐘，黑洞在自己的分享圖
      const [, wormhole, clocks] = document.querySelectorAll("main li :is(img, svg)");
      wormhole.setAttribute("class", "min-h-0 flex-1 object-cover");
      clocks.setAttribute("class", "min-h-0 flex-1 bg-sky");
      return `<div class="flex size-full flex-col divide-y">${wormhole.outerHTML}${clocks.outerHTML}</div>`;
    },
  },
  "/black-hole": {
    isFullBleed: true,
    render: () => `<img src="/black-hole.webp" alt="" class="size-full object-cover" />`,
  },
  "/wormhole": {
    isFullBleed: true,
    render: () => `<img src="/wormhole.webp" alt="" class="size-full object-cover" />`,
  },
  "/time-dilation": {
    render: () => {
      const clocks = [...document.querySelectorAll('main svg[viewBox="-50 -50 100 100"]')];
      const items = clocks.map((clock) => {
        const name = clock.nextElementSibling!.querySelector("p")!.textContent;
        clock.classList.remove("max-w-32", "sm:max-lg:w-28");
        return `<div class="flex-1 text-center text-3xl">${clock.outerHTML}<p class="mt-6">${name}</p></div>`;
      });
      return `<div class="flex size-full items-center gap-8">${items.join("")}</div>`;
    },
  },
  "/gravity": {
    render: () => {
      const chart = document.querySelector('[data-testid="ground"]')!.parentElement!.parentElement!;
      // 每公尺的長度，讓最高的人剛好在圖內
      chart.style.setProperty("--meter", "82px");
      return `<div class="flex size-full flex-col justify-center text-xl">${chart.outerHTML}</div>`;
    },
  },
  "/scale": {
    // 停在太陽，左邊是木星、右邊是大角星的邊緣
    source: "/scale?at=sun",
    isFullBleed: true,
    render: () => {
      const chart = document.querySelector("#chart svg")!;
      chart.querySelectorAll("path[data-index]").forEach((leader) => leader.remove());
      // 較窄的版面只裁掉右側
      chart.setAttribute("preserveAspectRatio", "xMinYMid slice");
      chart.setAttribute("class", "size-full bg-sky");
      return chart.outerHTML;
    },
  },
  "/birthday": {
    // 把某一晚的星圖放大到天頂附近，標出其中一顆星當作生日星
    source: "/birthday?date=1995-08-17&city=taipei",
    isFullBleed: true,
    render: () => {
      const chart = document.querySelector("main figure svg")!;
      chart.querySelectorAll("text").forEach((text) => text.remove());
      // 星點原本是給小圖看的，放大後要畫細一點
      chart.querySelectorAll("[stroke-linecap] path").forEach((stars) => {
        stars.setAttribute("stroke-width", String(Number(stars.getAttribute("stroke-width")) / 2));
      });
      chart.setAttribute("viewBox", "-45 -45 90 90");
      chart.setAttribute("preserveAspectRatio", "xMidYMid slice");
      chart.setAttribute("class", "size-full bg-sky");
      // 織女星的位置
      chart.insertAdjacentHTML(
        "beforeend",
        `<path d="M0 -7Q.8 -.8 7 0Q.8 .8 0 7Q-.8 .8 -7 0Q-.8 -.8 0 -7Z" transform="translate(1.9 -11.8) scale(0.6)" class="fill-primary" />`,
      );
      return chart.outerHTML;
    },
  },
  "/widgets": {
    // 上下排兩個小工具，下面那個超出圖的邊緣
    isFullBleed: true,
    render: () => {
      const { src } = document.querySelector<HTMLIFrameElement>("main iframe")!;
      const moon = src.replace("theme=auto", "theme=dark");
      const frames = [
        { url: moon, height: 260 },
        { url: moon.replace("/embed/moon", "/embed/events"), height: 360 },
      ].map(({ url, height }) => `<iframe src="${url}" width="320" height="${height}"></iframe>`);
      return `<div class="flex h-full flex-col items-center gap-6 overflow-hidden bg-sky pt-8 *:shrink-0" style="zoom: 1.5">${frames.join("")}</div>`;
    },
  },
  "/developers": {
    render: () => {
      const paths = [...document.querySelectorAll('main li a[href^="/api/v1/"]')].slice(0, 7);
      const rows = paths.map(
        ({ textContent }) =>
          `<li class="flex flex-1 items-center font-mono text-3xl">${textContent}</li>`,
      );
      return `<ul class="ml-auto flex h-full w-115 flex-col divide-y border-y">${rows.join("")}</ul>`;
    },
  },
};

/** 在瀏覽器內執行：把整頁換成分享圖的版型，品牌取自頁首，顏色與字型沿用網站的樣式 */
function compose(content: {
  title: string;
  tagline: string;
  figure: string;
  isFullBleed: boolean;
}) {
  const brand = document.querySelector("header a")!;
  const figureClass = content.isFullBleed
    ? "h-full w-145 shrink-0 border-l"
    : "mr-12 size-134 shrink-0";

  document.body.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-between overflow-hidden bg-background">
      <div class="flex h-full w-140 flex-col justify-between py-12 pl-14">
        <div style="zoom: 1.6">${brand.outerHTML}</div>
        <div>
          <p class="text-[5rem] leading-[1.15] font-bold text-balance">${content.title}</p>
          <p class="mt-8 border-t border-foreground pt-6 text-[1.75rem] leading-normal text-balance text-muted-foreground">
            ${content.tagline}
          </p>
        </div>
      </div>
      <div class="${figureClass}">${content.figure}</div>
    </div>`;
}

// 伺服器與假來源都在這個程序內執行，因此固定 Date 就能讓各頁以同一時刻計算，重跑的結果也相同
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...args: [] | [string | number | Date]) {
    if (args.length === 0) {
      super(FIXED_TIME);
    } else {
      super(...args);
    }
  }
  static now() {
    return FIXED_TIME;
  }
} as DateConstructor;

// Node.js 不認得 `@/` 別名，改由 Vite 依 tsconfig 解析
async function load<Module>(path: string) {
  const { module } = await runnerImport<Module>(path, { root, resolve: { tsconfigPaths: true } });
  return module;
}

const { PUBLIC_PAGES } = await load<SitePages>("./src/lib/site-pages.ts");
const { getShareImage, SHARE_IMAGE } = await load<typeof import("../src/lib/share-image")>(
  "./src/lib/share-image.ts",
);
const { localizePath, SUPPORTED_LOCALES } =
  await load<typeof import("../src/i18n/config")>("./src/i18n/config.ts");
const {
  ASTEROID_SOURCE_URL,
  AURORA_SOURCE_URLS,
  ISS_SOURCE_URL,
  SOURCE_PORT,
  TIANGONG_SOURCE_URL,
  LAUNCH_SOURCE_URL,
  WEATHER_SOURCE_URL,
  WEB_PORT,
  WEB_URL,
} = await load<typeof import("../e2e/fixtures/servers")>("./e2e/fixtures/servers.ts");

Object.assign(process.env, {
  NODE_ENV: "development",
  VITE_SERVER_URL: "http://localhost:3000",
  LAUNCH_API_URL: LAUNCH_SOURCE_URL,
  ISS_TLE_URL: ISS_SOURCE_URL,
  TIANGONG_TLE_URL: TIANGONG_SOURCE_URL,
  ...AURORA_SOURCE_URLS,
  ASTEROID_API_URL: ASTEROID_SOURCE_URL,
  WEATHER_API_URL: WEATHER_SOURCE_URL,
  PORT: String(SOURCE_PORT),
});
await load("./e2e/fixtures/source-server.ts");
// 網站的樣式不含這個資料夾用到的類別，在這裡補上；不認得的字 Tailwind 會略過
const classes = new Set(
  readFileSync(import.meta.filename, "utf8").match(
    /(?<![\w./@-])[a-z*][\w:*-]*(\[[\w.]+\])?(?![\w./(])/g,
  ),
);
const styles = {
  name: "share-image-styles",
  enforce: "pre" as const,
  load(id: string) {
    const [file] = id.split("?");
    if (!file.endsWith("/src/index.css")) return null;
    return `${readFileSync(file, "utf8")}\n@source inline("${[...classes].join(" ")}");`;
  },
};
const server = await createServer({
  root,
  plugins: [styles],
  server: { port: WEB_PORT, strictPort: true },
});
await server.listen();

const { width, height } = SHARE_IMAGE;
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width, height },
  colorScheme: "dark",
  reducedMotion: "reduce",
});
await context.clock.setFixedTime(FIXED_TIME);

const requestedPaths = process.argv.slice(2);
if (requestedPaths.length === 0) {
  rmSync(outputDir, { recursive: true, force: true });
}
mkdirSync(outputDir, { recursive: true });

for (const { path } of PUBLIC_PAGES) {
  if (requestedPaths.length > 0 && !requestedPaths.includes(path)) continue;

  const { source = path, prepare, isFullBleed = false, render } = FIGURES[path];

  for (const locale of SUPPORTED_LOCALES) {
    const image = getShareImage(path, locale);
    const page = await context.newPage();
    await page.goto(`${WEB_URL}${localizePath(source, locale)}`, { waitUntil: "networkidle" });
    await prepare?.(page);
    const figure = await page.evaluate(render);
    await page.evaluate(compose, {
      title: image.title,
      tagline: image.tagline,
      figure,
      isFullBleed,
    });
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);

    let file: Buffer | undefined;
    for (const quality of QUALITIES) {
      file = await page.screenshot({ type: "jpeg", quality });
      if (file.length <= MAX_BYTES) break;
    }
    if (!file || file.length > MAX_BYTES) throw new Error(`${image.path} 超過大小上限`);

    writeFileSync(new URL(`../public${image.path}`, import.meta.url), file);
    console.log(`${image.path}　${Math.round(file.length / 1024)} KB`);
    await page.close();
  }
}

await browser.close();
await server.close();
// 假來源沒有提供關閉的方式
process.exit();
