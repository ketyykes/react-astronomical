import data from "@/lib/astronomy/central-eclipses.json";
import { getAllEclipses } from "@/lib/astronomy/eclipses.server";
import type { City, CityId } from "@/lib/cities";

/** 資料檔的一筆：城市看得到的日全食或日環食，time 是當地遮得最多的時刻 */
interface CentralEclipseRecord {
  kind: "total" | "annular";
  time: string;
  // 城市在全食帶或環食帶的界線附近、要看地球自轉的快慢才能確定時為 false
  isCertain: boolean;
}

export interface CentralEclipse {
  time: Date;
  isCertain: boolean;
  // 專頁的代稱；超出日月食資料的年份時為 null
  slug: string | null;
}

/** 資料推算到這一年年初 */
export const CENTRAL_ECLIPSE_LIMIT = 2200;

/** 2070 年 4 月 11 日鵝鑾鼻與蘭嶼看得到日全食，台灣各城市看到的遮蔽比例；時刻是鵝鑾鼻的食甚 */
export const TAIWAN_TOTAL_ECLIPSE = {
  time: new Date("2070-04-11T01:53:00Z"),
  obscurations: {
    taipei: 0.928,
    taoyuan: 0.924,
    taichung: 0.939,
    tainan: 0.967,
    kaohsiung: 0.979,
    hualien: 0.961,
    penghu: 0.938,
  } as Partial<Record<CityId, number>>,
};

const DAY = 86_400_000;
const records = data as Record<CityId, CentralEclipseRecord[]>;

function findNext(now: Date, city: City, kind: "total" | "annular"): CentralEclipse | null {
  const record = records[city.id].find(
    (item) => item.kind === kind && Date.parse(item.time) > now.getTime(),
  );
  if (!record) return null;
  const time = new Date(record.time);
  const eclipse = getAllEclipses().find(
    ({ type, peak }) => type === "solar" && Math.abs(Date.parse(peak) - time.getTime()) < DAY,
  );
  return { time, isCertain: record.isCertain, slug: eclipse?.slug ?? null };
}

/** 所選城市下一次看得到的日全食與日環食，2200 年以前沒有時為 null */
export function getNextCentralEclipses(now: Date, city: City) {
  return {
    total: findNext(now, city, "total"),
    annular: findNext(now, city, "annular"),
    // 台灣的城市都看不到 2200 年以前的日全食，另外說明最近的一次
    taiwanObscuration: TAIWAN_TOTAL_ECLIPSE.obscurations[city.id] ?? null,
  };
}
