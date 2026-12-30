/**
 * 網站的頁面分類，頁首選單、手機選單與頁尾索引共用，依顯示順序排列。
 * key 對應 common.ts 的 nav.categories 與 nav.pages；新增公開頁面時要放進一個分類，漏掉時 navigation.test.ts 會失敗
 */
export const NAV_CATEGORIES = [
  {
    key: "tonight",
    pages: [
      { path: "/", key: "home" },
      { path: "/sky", key: "sky" },
      { path: "/stargazing", key: "stargazing" },
      { path: "/stargazing/taiwan", key: "stargazingSpots" },
      { path: "/planets", key: "planets" },
      { path: "/moon", key: "moon" },
      { path: "/sun", key: "sun" },
      { path: "/sun/taiwan", key: "sunSpots" },
      { path: "/constellations", key: "constellations" },
      { path: "/iss", key: "iss" },
      { path: "/milky-way", key: "milkyWay" },
    ],
  },
  {
    key: "events",
    pages: [
      { path: "/eclipses", key: "eclipses" },
      { path: "/meteor-showers", key: "meteors" },
      { path: "/aurora", key: "aurora" },
      { path: "/calendar", key: "calendar" },
    ],
  },
  {
    key: "worlds",
    pages: [
      { path: "/solar-system", key: "solarSystem" },
      { path: "/mars", key: "mars" },
      { path: "/asteroids", key: "asteroids" },
      { path: "/exoplanets", key: "exoplanets" },
    ],
  },
  {
    key: "missions",
    pages: [
      { path: "/launches", key: "launches" },
      { path: "/probes", key: "probes" },
      { path: "/moon-landings", key: "moonLandings" },
      { path: "/mars-landings", key: "marsLandings" },
      { path: "/history", key: "history" },
    ],
  },
  {
    key: "lab",
    pages: [
      { path: "/lab", key: "lab" },
      { path: "/black-hole", key: "blackHole" },
      { path: "/wormhole", key: "wormhole" },
      { path: "/time-dilation", key: "timeDilation" },
      { path: "/gravity", key: "gravity" },
      { path: "/scale", key: "scale" },
      { path: "/birthday", key: "birthday" },
    ],
  },
] as const;

export type NavCategory = (typeof NAV_CATEGORIES)[number];
export type NavPath = NavCategory["pages"][number]["path"];

/** 目前網址（不含語系前綴）屬於哪個頁面，子頁也算；首頁沒有子頁。不在分類裡時為 undefined */
export function getCurrentPage(pathname: string): NavPath | undefined {
  // 子頁（例如 /sun/taiwan）排在上層頁面後面，取最後一個符合的
  return NAV_CATEGORIES.flatMap<NavPath>(({ pages }) => pages.map(({ path }) => path))
    .filter((path) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)))
    .at(-1);
}
