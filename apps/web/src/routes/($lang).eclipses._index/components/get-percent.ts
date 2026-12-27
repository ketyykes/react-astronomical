/** 遮蔽比例轉為整數百分比；不到全部時最多顯示 99，避免誤認為全食 */
export function getPercent(obscuration: number): number {
  if (obscuration >= 1) {
    return 100;
  }
  return Math.min(99, Math.max(1, Math.round(obscuration * 100)));
}
