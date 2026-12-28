import type { GeoPoint, MapPoint } from "@/lib/astronomy/iss-track";

// 日食地圖的座標：以某地為正中央的正射投影，y 向下為正；純函式，前端可匯入

/** 地球的半徑 */
export const GLOBE_RADIUS = 1000;

const RADIANS = Math.PI / 180;

export function createGlobeProjection(center: GeoPoint) {
  const sinCenter = Math.sin(center.latitude * RADIANS);
  const cosCenter = Math.cos(center.latitude * RADIANS);

  /** 背面的地點移到球面邊緣，跨越邊緣的外框才會沿著邊緣封閉 */
  function project({ latitude, longitude }: GeoPoint): MapPoint & { isFront: boolean } {
    const sinLatitude = Math.sin(latitude * RADIANS);
    const cosLatitude = Math.cos(latitude * RADIANS);
    const angle = (longitude - center.longitude) * RADIANS;
    const x = cosLatitude * Math.sin(angle);
    const y = sinCenter * cosLatitude * Math.cos(angle) - cosCenter * sinLatitude;
    const depth = sinCenter * sinLatitude + cosCenter * cosLatitude * Math.cos(angle);
    const isFront = depth >= 0;
    // 正中央的正後方沒有最近的邊緣，任取一點
    const scale = GLOBE_RADIUS / (isFront ? 1 : Math.hypot(x, y) || 1);
    return { x: x * scale, y: y * scale, isFront };
  }

  /** 地圖上的位置換算成經緯度；球面以外時為 null */
  function unproject({ x, y }: MapPoint): GeoPoint | null {
    const right = x / GLOBE_RADIUS;
    const up = -y / GLOBE_RADIUS;
    const depth = Math.sqrt(1 - right ** 2 - up ** 2);
    if (Number.isNaN(depth)) {
      return null;
    }
    const longitude =
      center.longitude + Math.atan2(right, depth * cosCenter - up * sinCenter) / RADIANS;
    return {
      latitude: Math.asin(Math.min(1, Math.max(-1, depth * sinCenter + up * cosCenter))) / RADIANS,
      longitude: longitude - 360 * Math.round(longitude / 360),
    };
  }

  return { project, unproject };
}
