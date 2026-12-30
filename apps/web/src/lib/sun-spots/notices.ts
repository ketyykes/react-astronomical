import type { SunSpotId } from "@/lib/sun-spots/sun-spots";

/** open 照常開放；limited 要先申請或那個時間進不去，不列入推薦；closed 整個封閉 */
export type SpotAccess = "open" | "limited" | "closed";

/**
 * 出發前要知道的封閉、管制與開放時間。from 與 until 是適用的日期（含當天），過期後自動不再顯示。
 * 文字在語系檔 sun-spots 的 notices，short 列在清單，text 寫在專頁
 */
const SPOT_NOTICES = [
  {
    id: "alishanTrain",
    spots: ["alishan"],
    from: "2027-01-01",
    until: "2027-01-01",
    access: "open",
    source: "https://money.udn.com/money/story/124512/9966337",
  },
  {
    id: "longpanNewYear",
    spots: ["longpan"],
    from: "2027-01-01",
    until: "2027-01-01",
    access: "open",
    source: "https://money.udn.com/money/story/124512/9966337",
  },
  {
    id: "sandiaojiaoClosed",
    spots: ["sandiaojiao"],
    from: "2026-12-23",
    until: "2027-08-01",
    access: "closed",
    source:
      "https://www.motcmpb.gov.tw/Information/Detail/3be63d41-b507-4a8c-a370-6a8f030dc411?SiteId=1&NodeId=15",
  },
  {
    id: "hehuanSnow",
    spots: ["hehuanshan", "wuling"],
    from: "2026-12-20",
    until: "2027-03-01",
    access: "open",
    source: "https://www.cna.com.tw/news/aloc/202612220157.aspx",
  },
  {
    id: "hehuanNewYear",
    spots: ["hehuanshan", "wuling"],
    from: "2027-01-01",
    until: "2027-01-04",
    access: "open",
    source:
      "https://life.tw/article/%E5%85%83%E6%97%A6%E8%B5%B7%E9%80%A34%E5%A4%A9%E6%81%90%E7%B5%90%E5%86%B0-%E5%8F%B014%E7%94%B2%E7%B7%9A-%E7%BF%A0%E5%B3%B0%E8%87%B3%E5%A4%A7%E7%A6%B9%E5%B6%BA-%E4%B8%8D%E6%8E%92%E9%99%A4%E5%B0%81%E8%B7%AF-3290414",
  },
  {
    id: "hehuanCarpool",
    spots: ["hehuanshan", "wuling"],
    from: "2026-11-01",
    until: null,
    access: "open",
    source: "https://www.moi.gov.tw/News_Content.aspx?n=2&s=342927",
  },
  {
    id: "yushanPermit",
    spots: ["yushan"],
    from: "2026-01-01",
    until: null,
    access: "limited",
    source: "https://www.ysnp.gov.tw/Folder/Mountaineering",
  },
  {
    id: "yushanSnow",
    spots: ["yushan"],
    from: "2027-01-01",
    until: "2027-03-31",
    access: "limited",
    source:
      "https://www.ysnp.gov.tw/Announcement/C001000?ID=2dd62a7e-7f2a-48ec-b3ba-f3f3b5451367&PageType=1",
  },
  {
    id: "taipingshanNewYear",
    spots: ["taipingshan"],
    from: "2027-01-01",
    until: "2027-01-01",
    access: "open",
    source: "https://news.tvbs.com.tw/life/4071690",
  },
  {
    id: "taipingshanClosed",
    spots: ["taipingshan"],
    from: "2027-02-05",
    until: "2027-02-05",
    access: "closed",
    source: "https://tps.forest.gov.tw/TPSWeb/wSite/ct?xItem=2995&ctNode=227&mp=1",
  },
  {
    id: "taipingshanHours",
    spots: ["taipingshan"],
    from: "2026-01-01",
    until: null,
    access: "open",
    source: "https://tps.forest.gov.tw/TPSWeb/wSite/ct?xItem=2995&ctNode=227&mp=1",
  },
  {
    id: "ludaoHours",
    spots: ["ludao"],
    from: "2026-12-01",
    until: "2027-03-31",
    access: "limited",
    source: "https://www.eastcoast-nsa.gov.tw/zh-tw/attractions/detail/95/",
  },
  {
    id: "sanxiantaiBridge",
    spots: ["sanxiantai"],
    from: "2026-05-04",
    until: "2027-12-31",
    access: "open",
    source: "https://tour.taitung.gov.tw/zh-tw/attraction/details/333",
  },
] as const satisfies readonly {
  id: string;
  spots: SunSpotId[];
  from: string;
  until: string | null;
  access: SpotAccess;
  source: string;
}[];

export type SpotNotice = (typeof SPOT_NOTICES)[number];
export type SpotNoticeId = SpotNotice["id"];

// 這些日子太平山的開園時間另有公告
const TAIPINGSHAN_EXCEPTIONS = ["2027-01-01", "2027-02-05"];

/** 某一天去這個地點要注意的事 */
export function getSpotNotices(id: SunSpotId, date: string): SpotNotice[] {
  return SPOT_NOTICES.filter(
    ({ id: noticeId, spots, from, until }) =>
      (spots as readonly SunSpotId[]).includes(id) &&
      date >= from &&
      (until === null || date <= until) &&
      !(noticeId === "taipingshanHours" && TAIPINGSHAN_EXCEPTIONS.includes(date)),
  );
}

/** 那一天能不能去，取最嚴格的一則 */
export function getSpotAccess(notices: SpotNotice[]): SpotAccess {
  if (notices.some(({ access }) => access === "closed")) return "closed";
  return notices.some(({ access }) => access === "limited") ? "limited" : "open";
}

/** 最後一次查證封閉與管制的日期 */
export const NOTICES_CHECKED_ON = "2026-12-30";
