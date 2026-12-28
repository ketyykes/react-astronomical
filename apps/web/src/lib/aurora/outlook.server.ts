import z from "zod";

const DAY = 86_400_000;
const DAY_COUNT = 27;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface OutlookDay {
  // YYYY-MM-DD，世界時的日期
  date: string;
  maxKp: number;
}

export interface Outlook {
  issuedAt: Date;
  days: OutlookDay[];
}

// 以 YYYY-MM-DD 驗證，日期不存在或月份不認得時拋出錯誤
function toDate(year: string, month: string, day: string) {
  const monthNumber = String(MONTHS.indexOf(month) + 1).padStart(2, "0");
  return z.iso.date().parse(`${year}-${monthNumber}-${day}`);
}

/** 解析 NOAA 的 27 天展望純文字；格式不符或日期不連續時拋出錯誤 */
export function parseOutlook(text: string): Outlook {
  const issued = /^:Issued: (\d{4}) (\w{3}) (\d{2}) (\d{2})(\d{2}) UTC\s*$/m.exec(text);
  if (!issued) {
    throw new Error("Outlook has no issue time");
  }
  const [, year, month, day, hours, minutes] = issued;
  const issuedAt = z.coerce.date().parse(`${toDate(year, month, day)}T${hours}:${minutes}:00Z`);

  // 欄位依序為日期、10.7 公分電波通量、A 指數與最高 Kp
  const rows = text.matchAll(/^(\d{4}) (\w{3}) (\d{2})\s+\d+\s+\d+\s+(\d)\s*$/gm);
  const days = [...rows].map(([, rowYear, rowMonth, rowDay, kp]) => ({
    date: toDate(rowYear, rowMonth, rowDay),
    maxKp: Number(kp),
  }));
  const isContinuous = days.every(
    ({ date }, index) => Date.parse(date) === Date.parse(days[0].date) + index * DAY,
  );
  if (days.length !== DAY_COUNT || !isContinuous) {
    throw new Error(`Outlook does not list ${DAY_COUNT} consecutive days`);
  }
  return { issuedAt, days };
}
