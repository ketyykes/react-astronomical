// 天氣的假來源，結構取自 MET Norway 的 /weatherapi/locationforecast/2.0/compact，只保留會用到的欄位

const HOUR = 3_600_000;

// 以台灣早上 6:30 換日，整晚都在同一天
const getDay = (time: number) => Math.floor((time + 1.5 * HOUR) / (24 * HOUR));

/**
 * 從現在起 60 小時的逐時雲量。isCloudy 為每晚都是陰天；否則以台灣的夜晚安排：
 * 今晚 22 點起放晴，明晚多雲，後天晚上時多時少
 */
export function createWeather(now: Date, isCloudy = false) {
  const start = Math.floor(now.getTime() / HOUR) * HOUR;
  const today = getDay(now.getTime());

  const timeseries = Array.from({ length: 60 }, (_, index) => {
    const time = start + index * HOUR;
    const night = getDay(time) - today;
    const hour = new Date(time).getUTCHours();
    let cloud = 48.2 + (index % 4) * 6;
    if (isCloudy || night === 1) {
      cloud = 86.7 + (index % 5) * 3;
    } else if (night === 0) {
      cloud = hour >= 14 && hour < 20 ? 8.6 + (index % 3) * 4 : 52.3 + (index % 4) * 7;
    }
    return {
      time: new Date(time).toISOString().replace(".000Z", "Z"),
      data: { instant: { details: { cloud_area_fraction: cloud } }, next_1_hours: {} },
    };
  });
  return { properties: { meta: { updated_at: now.toISOString() }, timeseries } };
}
