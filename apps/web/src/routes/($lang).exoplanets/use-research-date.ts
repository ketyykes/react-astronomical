import { useLocale } from "@/hooks/use-locale";
import { RESEARCH_DATE } from "@/lib/exoplanets/notable";
import { formatMonth } from "@/lib/format-time";

/** 行星研究現況截至哪一個月，例如「2026年12月」 */
export function useResearchDate(): string {
  const { locale } = useLocale();
  return formatMonth(new Date(RESEARCH_DATE), locale, "UTC");
}
