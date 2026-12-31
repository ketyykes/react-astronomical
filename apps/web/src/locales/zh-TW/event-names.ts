import type { LunarEclipseKind, SolarEclipseKind } from "@/lib/astronomy/eclipse-catalog-builder";
import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";

// 日食、月食與流星雨的名稱；獨立成檔，只列出天象名稱的頁面才不會載入那兩頁的全部文字
export default {
  meteorShowers: {
    quadrantids: "象限儀座流星雨",
    lyrids: "天琴座流星雨",
    "eta-aquariids": "寶瓶座 η 流星雨",
    "southern-delta-aquariids": "寶瓶座 δ 南支流星雨",
    "alpha-capricornids": "摩羯座 α 流星雨",
    perseids: "英仙座流星雨",
    draconids: "天龍座流星雨",
    "southern-taurids": "金牛座南支流星雨",
    orionids: "獵戶座流星雨",
    "northern-taurids": "金牛座北支流星雨",
    leonids: "獅子座流星雨",
    geminids: "雙子座流星雨",
    ursids: "小熊座流星雨",
  } satisfies Record<MeteorShowerId, string>,
  solar: {
    total: "日全食",
    annular: "日環食",
    hybrid: "全環食",
    partial: "日偏食",
  } satisfies Record<SolarEclipseKind, string>,
  lunar: {
    total: "月全食",
    partial: "月偏食",
    penumbral: "半影月食",
  } satisfies Record<LunarEclipseKind, string>,
};
