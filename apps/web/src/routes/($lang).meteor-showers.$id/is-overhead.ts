// 仰角達到這個度數時接近頭頂，方位沒有參考價值
const OVERHEAD_ALTITUDE = 75;

export function isOverhead(altitude: number): boolean {
  return altitude >= OVERHEAD_ALTITUDE;
}
