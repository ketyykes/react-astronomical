import type { OrbitPoint } from "@/lib/astronomy/mars";

const POINTS = 60;

/** 軌道取樣點中，黃經最接近指定方向的日距；每 3 度一點，誤差小於 0.005 天文單位 */
function getDistanceAt(orbitPath: OrbitPoint[], longitude: number): number {
  const getOffset = (point: OrbitPoint) =>
    Math.abs(((point.longitude - longitude + 540) % 360) - 180);
  return orbitPath.reduce((a, b) => (getOffset(b) < getOffset(a) ? b : a)).distanceAu;
}

/** 霍曼轉移：以地球出發位置為近日點、對面的火星軌道為遠日點的半個橢圓，太陽在焦點 */
export function getTransferPath(departure: OrbitPoint, marsPath: OrbitPoint[]): OrbitPoint[] {
  const perihelion = departure.distanceAu;
  const aphelion = getDistanceAt(marsPath, (departure.longitude + 180) % 360);
  const eccentricity = (aphelion - perihelion) / (aphelion + perihelion);

  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const anomaly = (i / POINTS) * 180;
    return {
      longitude: (departure.longitude + anomaly) % 360,
      distanceAu:
        (perihelion * (1 + eccentricity)) /
        (1 + eccentricity * Math.cos((anomaly * Math.PI) / 180)),
    };
  });
}
