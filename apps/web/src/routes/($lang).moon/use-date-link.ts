import { useSearchParams } from "react-router";

/** 取得看某一天的連結；今晚不必帶日期，月曆換成那一天的月份 */
export function useDateLink(tonight: string) {
  const [searchParams] = useSearchParams();

  return (date: string) => {
    const params = new URLSearchParams(searchParams);
    params.delete("month");
    params.delete("date");
    if (date !== tonight) params.set("date", date);
    return { search: params.toString() };
  };
}
