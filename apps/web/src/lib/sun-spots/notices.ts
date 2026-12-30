import type { SunSpotId } from "@/lib/sun-spots/sun-spots";

/**
 * 出發前要知道的封閉、管制與開放時間。from 與 until 是適用的日期（含當天），過期後自動不再顯示；
 * isClosed 表示整個地點進不去。文字在語系檔 sun-spots 的 notices，short 列在清單，text 寫在專頁
 */
const SPOT_NOTICES = [
  {
    id: "sandiaojiaoClosed",
    spots: ["sandiaojiao"],
    from: "2026-12-23",
    until: "2027-08-01",
    isClosed: true,
    source:
      "https://www.motcmpb.gov.tw/Information/Detail/3be63d41-b507-4a8c-a370-6a8f030dc411?SiteId=1&NodeId=15",
  },
  {
    id: "hehuanSnow",
    spots: ["hehuanshan", "wuling"],
    from: "2027-01-01",
    until: "2027-03-01",
    isClosed: false,
    source: "https://www.cna.com.tw/news/aloc/202612220157.aspx",
  },
  {
    id: "hehuanCarpool",
    spots: ["hehuanshan", "wuling"],
    from: "2026-11-01",
    until: null,
    isClosed: false,
    source: "https://www.moi.gov.tw/News_Content.aspx?n=2&s=342927",
  },
  {
    id: "yushanSnow",
    spots: ["yushan"],
    from: "2027-01-01",
    until: "2027-03-31",
    isClosed: false,
    source:
      "https://www.ysnp.gov.tw/Announcement/C001000?ID=2dd62a7e-7f2a-48ec-b3ba-f3f3b5451367&PageType=1",
  },
  {
    id: "taipingshanNewYear",
    spots: ["taipingshan"],
    from: "2027-01-01",
    until: "2027-01-01",
    isClosed: false,
    source: "https://news.tvbs.com.tw/life/4071690",
  },
  {
    id: "taipingshanHours",
    spots: ["taipingshan"],
    from: "2027-01-02",
    until: null,
    isClosed: false,
    source: "https://tps.forest.gov.tw/TPSWeb/wSite/ct?xItem=2995&ctNode=227&mp=1",
  },
  {
    id: "sanxiantaiBridge",
    spots: ["sanxiantai"],
    from: "2026-05-04",
    until: "2027-12-31",
    isClosed: false,
    source: "https://tour.taitung.gov.tw/zh-tw/attraction/details/333",
  },
] as const satisfies readonly {
  id: string;
  spots: SunSpotId[];
  from: string;
  until: string | null;
  isClosed: boolean;
  source: string;
}[];

export type SpotNotice = (typeof SPOT_NOTICES)[number];
export type SpotNoticeId = SpotNotice["id"];

/** 某一天去這個地點要注意的事 */
export function getSpotNotices(id: SunSpotId, date: string): SpotNotice[] {
  return SPOT_NOTICES.filter(
    ({ spots, from, until }) =>
      (spots as readonly SunSpotId[]).includes(id) &&
      date >= from &&
      (until === null || date <= until),
  );
}

/** 最後一次查證封閉與管制的日期 */
export const NOTICES_CHECKED_ON = "2026-12-30";
