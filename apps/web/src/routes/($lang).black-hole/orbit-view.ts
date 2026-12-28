/** 觀察者繞著黑洞的位置，以及要不要套用都卜勒效應 */
export interface OrbitView {
  // 高於盤面的角度（度），90 為正上方
  elevation: number;
  // 繞著黑洞轉動的角度（弧度），往右看為正
  azimuth: number;
  // 到黑洞中心的距離，單位為史瓦西半徑
  distance: number;
  hasDoppler: boolean;
}

/** 某一刻的畫面 */
export interface DiskView extends OrbitView {
  // 盤面已經旋轉的秒數
  time: number;
}

// 角度為 0 時正好看著盤面的側緣，薄盤會消失
export const ELEVATION = { min: 2, max: 90 };
// 最近仍在盤面外緣之外
export const DISTANCE = { min: 15, max: 60 };

// 與 public/black-hole.webp 相同（盤面還沒開始旋轉）
export const START_VIEW: OrbitView = {
  elevation: 10,
  azimuth: 0,
  distance: 20,
  hasDoppler: true,
};

const DEGREE = Math.PI / 180;

/** 轉動視角（弧度，見 LiveFigure 的 onTurn）；拖曳時盤面靠近自己的一側跟著指標走 */
export function turnView(view: OrbitView, yaw: number, pitch: number): OrbitView {
  const elevation = view.elevation + pitch / DEGREE;
  return {
    ...view,
    azimuth: view.azimuth - yaw,
    elevation: Math.max(ELEVATION.min, Math.min(ELEVATION.max, elevation)),
  };
}
