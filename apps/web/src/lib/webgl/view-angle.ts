// 垂直方向從中央到邊緣的視角是 31 度
const HALF_VIEW = Math.tan((31 * Math.PI) / 180);

/** 畫面中央每個像素涵蓋的角度（弧度） */
export function getRadiansPerPixel(height: number): number {
  return (2 * HALF_VIEW) / height;
}
