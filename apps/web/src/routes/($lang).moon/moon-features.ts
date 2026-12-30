/**
 * 月面圖上標出的地形，由北到南。經緯度是國際天文學聯合會的地名座標（USGS 行星地名資料庫），東經為正。
 * 月海是肉眼看得到的黑影；隕石坑是 NASA 列為視力好的人有機會用肉眼看到的四個。
 */
export const SEAS = {
  frigoris: { latitude: 57.59, longitude: -0.01 },
  imbrium: { latitude: 34.72, longitude: -14.91 },
  serenitatis: { latitude: 27.29, longitude: 18.36 },
  procellarum: { latitude: 20.67, longitude: -56.68 },
  crisium: { latitude: 16.18, longitude: 59.1 },
  tranquillitatis: { latitude: 8.35, longitude: 30.83 },
  fecunditatis: { latitude: -7.83, longitude: 53.67 },
  nectaris: { latitude: -15.19, longitude: 34.6 },
  nubium: { latitude: -20.59, longitude: -17.29 },
  humorum: { latitude: -24.48, longitude: -38.57 },
};
export const CRATERS = {
  aristarchus: { latitude: 23.73, longitude: -47.49 },
  copernicus: { latitude: 9.62, longitude: -20.08 },
  kepler: { latitude: 8.12, longitude: -38.01 },
  tycho: { latitude: -43.3, longitude: -11.22 },
};
export type SeaId = keyof typeof SEAS;
export type CraterId = keyof typeof CRATERS;
