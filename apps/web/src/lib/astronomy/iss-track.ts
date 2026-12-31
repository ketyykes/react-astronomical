// 太空站地面軌跡的型別、內插與世界地圖座標；純函式，前端可匯入（不可匯入 satellite.js 或 astronomy-engine）

export interface GeoPoint {
  // 北緯為正
  latitude: number;
  // 東經為正，-180 至 180
  longitude: number;
}

// 每個陣列的第 n 項是 startTime 之後 n 個 TRACK_STEP 的數值；拆成數字陣列以縮小傳輸體積
export interface IssTrack {
  startTime: number;
  latitudes: number[];
  longitudes: number[];
  // 相對於地球橢球面（WGS84）
  altitudesKm: number[];
  // 相對於地心、不隨地球自轉的速度
  speedsKmh: number[];
  // 1 為受陽光照射，0 為在地球影子內
  sunlit: number[];
}

export interface IssPosition extends GeoPoint {
  altitudeKm: number;
  speedKmh: number;
  isSunlit: boolean;
}

export interface MapPoint {
  x: number;
  y: number;
}

export const TRACK_STEP = 60_000;
// 太空站繞地球一圈的時間（毫秒）
export const ORBIT_MS = 93 * 60_000;
export const MAP_WIDTH = 720;
export const MAP_HEIGHT = 360;

const RADIANS = Math.PI / 180;
const DAY = 24 * 60 * 60_000;
const J2000 = Date.UTC(2000, 0, 1, 12);
// 晝夜分界的取樣間隔（度）
const NIGHT_STEP = 5;

function normalizeLongitude(longitude: number) {
  return ((((longitude + 180) % 360) + 360) % 360) - 180;
}

// 等距圓柱投影：經度與緯度各以相同比例對應到 x 與 y
export function projectToMap({ latitude, longitude }: GeoPoint): MapPoint {
  return {
    x: ((longitude + 180) / 360) * MAP_WIDTH,
    y: ((90 - latitude) / 180) * MAP_HEIGHT,
  };
}

// 繪圖精度到 0.1 即足夠，並避免路徑字串過長
function toDrawingPoint(point: GeoPoint): MapPoint {
  const { x, y } = projectToMap(point);
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

function toUnitVector(latitude: number, longitude: number) {
  const cosLatitude = Math.cos(latitude * RADIANS);
  return [
    cosLatitude * Math.cos(longitude * RADIANS),
    cosLatitude * Math.sin(longitude * RADIANS),
    Math.sin(latitude * RADIANS),
  ];
}

// 各瀏覽器與伺服器的三角函數末位可能不同；先取到小數 6 位（約 10 公分），之後四捨五入的結果才會一致
function toDegrees(radians: number) {
  return Number((radians / RADIANS).toFixed(6));
}

// 依時間（毫秒）在相鄰兩點間沿球面內插；超出取樣範圍時停在端點
export function getIssPosition(track: IssTrack, time: number): IssPosition {
  const { latitudes, longitudes, altitudesKm, speedsKmh, sunlit } = track;
  const lastIndex = latitudes.length - 1;
  const steps = Math.min(Math.max((time - track.startTime) / TRACK_STEP, 0), lastIndex);
  const index = Math.min(Math.floor(steps), lastIndex - 1);
  const ratio = steps - index;

  const start = toUnitVector(latitudes[index], longitudes[index]);
  const end = toUnitVector(latitudes[index + 1], longitudes[index + 1]);
  const angle = Math.acos(start[0] * end[0] + start[1] * end[1] + start[2] * end[2]);
  const startWeight = Math.sin((1 - ratio) * angle);
  const endWeight = Math.sin(ratio * angle);
  const [x, y, z] = start.map((value, axis) => value * startWeight + end[axis] * endWeight);

  const interpolate = (values: number[]) =>
    values[index] + (values[index + 1] - values[index]) * ratio;

  return {
    latitude: toDegrees(Math.atan2(z, Math.hypot(x, y))),
    longitude: toDegrees(Math.atan2(y, x)),
    altitudeKm: interpolate(altitudesKm),
    speedKmh: interpolate(speedsKmh),
    isSunlit: sunlit[Math.round(steps)] === 1,
  };
}

// 將 [from, to]（毫秒）的軌跡轉為地圖上的線段；跨過 180 度經線時斷開，並在兩側邊緣補點
export function splitTrack(track: IssTrack, from: number, to: number): MapPoint[][] {
  const points: GeoPoint[] = [getIssPosition(track, from)];
  for (const [index, latitude] of track.latitudes.entries()) {
    const time = track.startTime + index * TRACK_STEP;
    if (time > from && time < to) {
      points.push({ latitude, longitude: track.longitudes[index] });
    }
  }
  points.push(getIssPosition(track, to));

  let segment = [toDrawingPoint(points[0])];
  const segments = [segment];
  for (const [index, point] of points.slice(1).entries()) {
    const previous = points[index];
    if (Math.abs(point.longitude - previous.longitude) > 180) {
      const edge = previous.longitude > 0 ? 180 : -180;
      // 兩點各自到邊緣的經度差
      const before = Math.abs(edge - previous.longitude);
      const after = Math.abs(-edge - point.longitude);
      // 兩點都恰好在 180 度經線上時不需內插
      const ratio = before / (before + after || 1);
      const latitude = previous.latitude + (point.latitude - previous.latitude) * ratio;

      segment.push(toDrawingPoint({ latitude, longitude: edge }));
      segment = [toDrawingPoint({ latitude, longitude: -edge })];
      segments.push(segment);
    }
    segment.push(toDrawingPoint(point));
  }
  return segments;
}

/** 格林威治恆星時（度）：春分點相對於經度 0 度的角度 */
export function getSiderealAngle(time: number): number {
  return 280.46062 + (360.98564737 * (time - J2000)) / DAY;
}

// 太陽直射點，取自 Astronomical Almanac 的簡易公式，誤差約 0.01 度
export function getSubsolarPoint(time: number): GeoPoint {
  const days = (time - J2000) / DAY;
  const anomaly = (357.528 + 0.9856003 * days) * RADIANS;
  const eclipticLongitude =
    (280.46 + 0.9856474 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) *
    RADIANS;
  const obliquity = 23.439 * RADIANS;

  const rightAscension =
    Math.atan2(Math.cos(obliquity) * Math.sin(eclipticLongitude), Math.cos(eclipticLongitude)) /
    RADIANS;
  return {
    latitude: Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude)) / RADIANS,
    longitude: normalizeLongitude(rightAscension - getSiderealAngle(time)),
  };
}

// 太陽低於地平線的區域，為地圖座標中的 SVG 路徑
export function getNightArea(time: number): string {
  const sun = getSubsolarPoint(time);
  // 赤緯為 0 時分界線與經線重合，緯度不再是經度的函式；保留極小的傾斜即可沿用同一公式
  const declination = Math.abs(sun.latitude) < 0.01 ? 0.01 : sun.latitude;
  const sinDeclination = Math.sin(declination * RADIANS);

  const longitudes = [-180, 180];
  for (let degrees = 0; degrees < 360; degrees += NIGHT_STEP) {
    // 等間隔的經度適合平緩處；赤緯接近 0 時分界線有近乎垂直的部分，再沿分界線等間隔取樣
    const angle = degrees * RADIANS;
    const hourAngle = Math.atan2(Math.cos(angle), -sinDeclination * Math.sin(angle)) / RADIANS;
    longitudes.push(normalizeLongitude(degrees), normalizeLongitude(sun.longitude + hourAngle));
  }
  longitudes.sort((a, b) => a - b);

  const terminator = longitudes.map((longitude) => {
    const hourAngle = (longitude - sun.longitude) * RADIANS;
    const latitude = Math.atan(-Math.cos(hourAngle) / Math.tan(declination * RADIANS)) / RADIANS;
    const { x, y } = toDrawingPoint({ latitude, longitude });
    return `${x},${y}`;
  });

  // 太陽在北半球時南極為永夜，反之亦然；沿著該側的地圖邊緣封閉
  const darkEdge = declination > 0 ? MAP_HEIGHT : 0;
  return `M${terminator.join("L")}L${MAP_WIDTH},${darkEdge}L0,${darkEdge}Z`;
}
