// 火星軌道的型別與內插；純函式，前端可匯入（不可匯入 astronomy-engine）
import { KM_PER_AU } from "@/lib/astronomy/constants";

export interface OrbitPoint {
  // 日心黃經（度）
  longitude: number;
  distanceAu: number;
}

export interface OrbitSample {
  // YYYY-MM-DD，該日 00:00 UTC
  time: string;
  earth: OrbitPoint;
  mars: OrbitPoint;
}

function interpolatePoint(start: OrbitPoint, end: OrbitPoint, ratio: number): OrbitPoint {
  // 取較短的轉向，避免跨 360 度時反向繞一圈
  const turn = ((end.longitude - start.longitude + 540) % 360) - 180;

  return {
    longitude: (start.longitude + turn * ratio + 360) % 360,
    distanceAu: start.distanceAu + (end.distanceAu - start.distanceAu) * ratio,
  };
}

function toXy({ longitude, distanceAu }: OrbitPoint): [number, number] {
  const angle = (longitude * Math.PI) / 180;
  return [distanceAu * Math.cos(angle), distanceAu * Math.sin(angle)];
}

// 依時間（毫秒）線性內插兩顆行星的位置與平面上的連線距離；超出取樣範圍時停在端點
export function getOrbitPositions(samples: OrbitSample[], time: number) {
  let endIndex = samples.findIndex((sample) => Date.parse(sample.time) > time);
  if (endIndex === -1) {
    endIndex = samples.length - 1;
  }
  endIndex = Math.max(endIndex, 1);

  const start = samples[endIndex - 1];
  const end = samples[endIndex];
  const startTime = Date.parse(start.time);
  const elapsed = (time - startTime) / (Date.parse(end.time) - startTime);
  const ratio = Math.min(Math.max(elapsed, 0), 1);

  const earth = interpolatePoint(start.earth, end.earth, ratio);
  const mars = interpolatePoint(start.mars, end.mars, ratio);
  const [earthX, earthY] = toXy(earth);
  const [marsX, marsY] = toXy(mars);

  return { earth, mars, distanceKm: Math.hypot(marsX - earthX, marsY - earthY) * KM_PER_AU };
}
