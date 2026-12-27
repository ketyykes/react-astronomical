import { formatNumber } from "@/lib/format-number";

/** 星等取到小數一位；兩種語系的寫法相同，不需要傳入語系 */
export function formatMagnitude(magnitude: number): string {
  return formatNumber(magnitude, "en", 1);
}
