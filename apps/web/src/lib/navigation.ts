/** 主導覽項目，依顯示順序排列；key 對應 common.ts 的 nav */
export const NAV_ITEMS = [
  { path: "/", key: "tonight" },
  { path: "/eclipses", key: "eclipses" },
  { path: "/meteor-showers", key: "meteors" },
  { path: "/moon", key: "moon" },
  { path: "/launches", key: "launches" },
  { path: "/probes", key: "probes" },
  { path: "/mars", key: "mars" },
] as const;
