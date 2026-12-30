import type { StarId } from "@/lib/astronomy/bright-stars";
import type { MoonSide } from "@/lib/astronomy/moon-neighbors.server";
import type { ConstellationId } from "@/lib/astronomy/sky-chart.server";
import type { MoonPhaseName, NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import type { NightWindowKind } from "@/lib/night-window";

export default {
  orientation: "北在上、東在左，像抬頭看天空。",
  turningOrientation: "你面向的方位在下，像抬頭看天空。",
  // 疊在星圖上的星座連結
  chartLinks: { label: "星圖上的星座", skip: "跳過星圖上的星座" },
  moon: "月亮",
  directions: {
    n: "北",
    ne: "東北",
    e: "東",
    se: "東南",
    s: "南",
    sw: "西南",
    w: "西",
    nw: "西北",
  },
  moonPhases: {
    new: "新月",
    waxingCrescent: "眉月",
    firstQuarter: "上弦月",
    waxingGibbous: "盈凸月",
    full: "滿月",
    waningGibbous: "虧凸月",
    lastQuarter: "下弦月",
    waningCrescent: "殘月",
  },
  planets: {
    mercury: "水星",
    venus: "金星",
    mars: "火星",
    jupiter: "木星",
    saturn: "土星",
  },
  // 一晚裡的時段：同一天、跨過午夜，或整段都在午夜之後
  windows: {
    sameDay: "{{date}} {{start}} 到 {{end}}",
    overnight: "{{date}} {{start}} 到隔天 {{end}}",
    early: "{{date}}凌晨 {{start}} 到 {{end}}",
  },
  // 接在這一晚的日期後面，不含日期
  nightWindows: {
    sameDay: "{{start}} 到 {{end}}",
    overnight: "{{start}} 到隔天 {{end}}",
    early: "隔天凌晨 {{start}} 到 {{end}}",
  },
  // 整晚多雲、但有短暫放晴時的補充
  briefBreak: "不到 30 分鐘的放晴沒有算進去。",
  constellations: {
    and: "仙女座",
    aqr: "寶瓶座",
    aql: "天鷹座",
    ari: "牡羊座",
    aur: "御夫座",
    boo: "牧夫座",
    cnc: "巨蟹座",
    cma: "大犬座",
    cap: "摩羯座",
    cas: "仙后座",
    cen: "半人馬座",
    cru: "南十字座",
    cyg: "天鵝座",
    gem: "雙子座",
    her: "武仙座",
    leo: "獅子座",
    lib: "天秤座",
    lyr: "天琴座",
    oph: "蛇夫座",
    ori: "獵戶座",
    peg: "飛馬座",
    per: "英仙座",
    psc: "雙魚座",
    sgr: "人馬座",
    sco: "天蠍座",
    tau: "金牛座",
    uma: "大熊座",
    umi: "小熊座",
    vir: "室女座",
  },
  // 在月亮的哪一邊
  moonSides: {
    above: "上方",
    aboveRight: "右上方",
    right: "右方",
    belowRight: "右下方",
    below: "下方",
    belowLeft: "左下方",
    left: "左方",
    aboveLeft: "左上方",
  },
  stars: {
    achernar: "水委一",
    polaris: "北極星",
    aldebaran: "畢宿五",
    rigel: "參宿七",
    capella: "五車二",
    betelgeuse: "參宿四",
    canopus: "老人星",
    sirius: "天狼星",
    procyon: "南河三",
    pollux: "北河三",
    regulus: "軒轅十四",
    spica: "角宿一",
    arcturus: "大角星",
    antares: "心宿二",
    vega: "織女星",
    altair: "牛郎星",
    deneb: "天津四",
    fomalhaut: "北落師門",
    rigilKentaurus: "南門二",
    hadar: "馬腹一",
    acrux: "十字架二",
    mimosa: "十字架三",
    alioth: "玉衡",
  },
} satisfies {
  orientation: string;
  turningOrientation: string;
  chartLinks: Record<"label" | "skip", string>;
  moon: string;
  directions: Record<string, string>;
  moonPhases: Record<MoonPhaseName, string>;
  planets: Record<NakedEyePlanet, string>;
  windows: Record<NightWindowKind, string>;
  nightWindows: Record<NightWindowKind, string>;
  briefBreak: string;
  constellations: Record<ConstellationId, string>;
  moonSides: Record<MoonSide, string>;
  stars: Record<StarId, string>;
};
