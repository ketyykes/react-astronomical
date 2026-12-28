/** 主導覽項目，依顯示順序排列；key 對應 common.ts 的 nav，related 是網址不在 path 之下、但屬於同一單元的頁面 */
export const NAV_ITEMS = [
  {
    path: "/",
    key: "tonight",
    related: ["/stargazing", "/constellations", "/milky-way", "/calendar"],
  },
  { path: "/eclipses", key: "eclipses" },
  { path: "/meteor-showers", key: "meteors" },
  { path: "/aurora", key: "aurora" },
  { path: "/moon", key: "moon", related: ["/moon-landings"] },
  { path: "/planets", key: "planets", related: ["/solar-system", "/asteroids", "/exoplanets"] },
  { path: "/iss", key: "iss" },
  { path: "/launches", key: "launches" },
  { path: "/probes", key: "probes", related: ["/history"] },
  { path: "/mars", key: "mars", related: ["/mars-landings"] },
  {
    path: "/lab",
    key: "lab",
    related: ["/black-hole", "/wormhole", "/time-dilation", "/gravity", "/scale", "/birthday"],
  },
] as const satisfies readonly { path: string; key: string; related?: readonly string[] }[];
