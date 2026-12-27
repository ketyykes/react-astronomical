import type { OrbitPoint } from "@/lib/astronomy/mars";

const POINTS = 60;

/** 霍曼轉移：以出發時的地球為近日點、抵達時的火星為遠日點的半個橢圓，太陽在焦點 */
export function getTransferPath(departure: OrbitPoint, arrival: OrbitPoint): OrbitPoint[] {
  const perihelion = departure.distanceAu;
  const aphelion = arrival.distanceAu;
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
