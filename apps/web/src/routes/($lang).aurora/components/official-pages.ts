/** NOAA 的官方頁面，取不到資料時與資料來源共用 */
export const OFFICIAL_PAGES = {
  forecast: "https://www.spaceweather.gov/products/3-day-forecast",
  map: "https://www.spaceweather.gov/products/aurora-30-minute-forecast",
  outlook:
    "https://www.spaceweather.gov/products/27-day-outlook-107-cm-radio-flux-and-geomagnetic-indices",
  now: "https://www.spaceweather.gov/products/planetary-k-index",
  warnings: "https://www.spaceweather.gov/products/alerts-watches-and-warnings",
};

/** NASA POWER 某個地點每個月的夜間平均雲量，打開就是數字 */
export function getPowerUrl({ latitude, longitude }: { latitude: number; longitude: number }) {
  return `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=CLOUD_AMT_NIGHT&community=RE&longitude=${longitude}&latitude=${latitude}&start=2001&end=2025&format=JSON`;
}

/** 判斷方式與統計資料的來源，常見問題與資料來源共用 */
export const SOURCE_PAGES = {
  scales: "https://www.spaceweather.gov/noaa-scales-explanation",
  tips: "https://www.spaceweather.gov/content/tips-viewing-aurora",
  // 各級 Kp 時，澳洲看得到極光的北界
  limit: "https://sws.bom.gov.au/Aurora/1/1",
  power: "https://power.larc.nasa.gov/data-access-viewer/",
  gfz: "https://kp.gfz.de/en/data",
  alaska: "https://www.gi.alaska.edu/monitors/aurora-forecast",
  met: "https://api.met.no/weatherapi/locationforecast/2.0/documentation",
  aacgm: "https://superdarn.thayer.dartmouth.edu/aacgm.html",
};
