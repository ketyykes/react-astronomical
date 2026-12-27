const DIRECTIONS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;

/** 方位角（度，北起順時針）最接近的八方位，作為翻譯鍵 */
export function getDirectionKey(azimuth: number) {
  return DIRECTIONS[Math.round(azimuth / 45) % 8];
}
