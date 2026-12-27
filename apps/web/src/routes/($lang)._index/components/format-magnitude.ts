/** 星等取到小數一位；四捨五入後的 -0 改為 0，負號使用減號字元才會與數字等寬 */
export function formatMagnitude(magnitude: number): string {
  const rounded = Math.round(magnitude * 10) / 10 || 0;
  return rounded.toFixed(1).replace("-", "\u2212");
}
