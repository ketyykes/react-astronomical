/** 播放的天數；一次盈虧平均是 29.5 天 */
export const MONTH_NIGHTS = 30;

/** 從地球看到的月面，角度都是度 */
export interface MoonView {
  // 太陽直射點的月面經度，0 至 360 度
  sunLongitude: number;
  // 月面正中央的緯度與經度；月球會輕微擺動，因此不一定是 0
  latitude: number;
  longitude: number;
  // 和平均距離時相比的倍數
  size: number;
  // 照亮的百分比，整數
  percent: number;
}

const mix = (from: number, to: number, ratio: number) => from + (to - from) * ratio;

/** 兩個月面之間；明暗界線往較近的方向移動 */
export function mixViews(from: MoonView, to: MoonView, ratio: number): MoonView {
  const turn = ((to.sunLongitude - from.sunLongitude + 540) % 360) - 180;
  return {
    sunLongitude: (from.sunLongitude + turn * ratio + 360) % 360,
    latitude: mix(from.latitude, to.latitude, ratio),
    longitude: mix(from.longitude, to.longitude, ratio),
    size: mix(from.size, to.size, ratio),
    percent: mix(from.percent, to.percent, ratio),
  };
}

/** 第 position 晚的月面，可以有小數；views 是每天晚上的月面 */
export function getViewAt(views: MoonView[], position: number): MoonView {
  const index = Math.min(Math.floor(position), views.length - 2);
  return mixViews(views[index], views[index + 1], position - index);
}
