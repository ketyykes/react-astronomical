import type { GeoPoint } from "@/lib/astronomy/iss-track";

const RADIANS = Math.PI / 180;
// WGS84 橢球，與軌跡的經緯度及高度相同
const EQUATORIAL_RADIUS_KM = 6378.137;
const ECCENTRICITY_SQUARED = 0.00669438;

/** 地心地固座標（公里） */
function toEarthFixed({ latitude, longitude }: GeoPoint, altitudeKm: number) {
  const sinLatitude = Math.sin(latitude * RADIANS);
  const cosLatitude = Math.cos(latitude * RADIANS);
  const radius = EQUATORIAL_RADIUS_KM / Math.sqrt(1 - ECCENTRICITY_SQUARED * sinLatitude ** 2);
  return [
    (radius + altitudeKm) * cosLatitude * Math.cos(longitude * RADIANS),
    (radius + altitudeKm) * cosLatitude * Math.sin(longitude * RADIANS),
    (radius * (1 - ECCENTRICITY_SQUARED) + altitudeKm) * sinLatitude,
  ];
}

/** 太空站與城市之間的直線距離（公里），會穿過地球，不是沿著地面的距離 */
export function getDistanceToCity(position: GeoPoint & { altitudeKm: number }, city: GeoPoint) {
  const [x, y, z] = toEarthFixed(position, position.altitudeKm);
  const [cityX, cityY, cityZ] = toEarthFixed(city, 0);
  return Math.hypot(x - cityX, y - cityY, z - cityZ);
}
