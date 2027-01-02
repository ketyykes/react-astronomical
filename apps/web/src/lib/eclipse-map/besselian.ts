import type { GeoPoint } from "@/lib/astronomy/iss-track";

// 以貝塞耳要素計算月影的位置與任意地點看到的情形；純函式，前端可匯入。
// 公式見《Explanatory Supplement to the Astronomical Almanac》日食一章：
// 基本平面通過地心且垂直於月影軸線，x 向東、y 向北、z 指向太陽，長度以地球赤道半徑為單位

/** 三次多項式的係數，依時間（小時）由低次到高次 */
type Polynomial = number[];

export interface BesselianElements {
  // 多項式的時間原點，也是全球食甚；世界時（UTC）
  peak: string;
  // 月影軸線在基本平面上的位置
  x: Polynomial;
  y: Polynomial;
  // 軸線方向的赤緯與格林威治時角（度）
  d: Polynomial;
  mu: Polynomial;
  // 基本平面上半影與本影的半徑；本影為負表示當地看到全食，為正表示環食
  l1: Polynomial;
  l2: Polynomial;
  // 半影錐與本影錐的半頂角正切
  tanF1: number;
  tanF2: number;
}

export interface LocalView {
  // 太陽在地平線上時看得到的類型；全食階段若在日出前或日落後則為 partial
  kind: "total" | "annular" | "partial";
  // 看得到的時段中最大的遮蔽比例（0–1，面積）
  obscuration: number;
  // 以下時刻皆為毫秒。初虧與復圓，不論太陽是否在地平線上
  begin: number;
  end: number;
  // 看得到的時段中遮蔽最大的時刻
  peak: number;
  totalBegin?: number;
  totalEnd?: number;
  // 太陽在地平線上的起訖
  visibleBegin: number;
  visibleEnd: number;
  // 遮蔽最大時的太陽仰角（度），含大氣折射
  altitude: number;
}

export type LocalCircumstances = LocalView | { kind: "none"; isNight: boolean };

const HOUR = 3_600_000;
const RADIANS = Math.PI / 180;
// 與 astronomy-engine 相同的地球扁率（極半徑除以赤道半徑）
export const POLAR_RATIO = 0.996647180302104;
// 低於這個遮蔽比例視為看不到，與站內各城市的資料一致
const MIN_VISIBLE_OBSCURATION = 0.005;
// 各地從初虧到食甚都不到 2.5 小時；全食與環食的一半不到 15 分鐘
const MAX_PARTIAL_HOURS = 2.5;
const MAX_CENTRAL_HOURS = 0.25;
// 半影碰到地球的時間，食甚前後各不到 3.5 小時
const MAX_GLOBAL_HOURS = 3.5;
const HORIZON_STEP = 1 / 12;
const OUTLINE_POINTS = 72;

function evaluate([c0, c1, c2, c3]: Polynomial, hours: number): number {
  return c0 + hours * (c1 + hours * (c2 + hours * c3));
}

export interface Moment {
  x: number;
  y: number;
  sinD: number;
  cosD: number;
  mu: number;
  l1: number;
  l2: number;
}

/** 某一刻月影軸線的位置、方向與影錐的半徑 */
export function getMoment(elements: BesselianElements, hours: number): Moment {
  const d = evaluate(elements.d, hours) * RADIANS;
  return {
    x: evaluate(elements.x, hours),
    y: evaluate(elements.y, hours),
    sinD: Math.sin(d),
    cosD: Math.cos(d),
    mu: evaluate(elements.mu, hours) * RADIANS,
    l1: evaluate(elements.l1, hours),
    l2: evaluate(elements.l2, hours),
  };
}

// --- 月影在地面的位置 ---

/** 基本平面上的一點沿軸線落在地面的位置；沒有碰到地球時移到最近的晨昏線上 */
export function projectToGround(moment: Moment, xi: number, eta: number) {
  const { sinD, cosD, mu } = moment;
  const limb = Math.hypot(xi, eta / Math.sqrt(sinD ** 2 + (POLAR_RATIO * cosD) ** 2));
  const isOnEarth = limb <= 1;
  const [u, v] = isOnEarth ? [xi, eta] : [xi / limb, eta / limb];

  // 視線與橢球 X² + Y² + (Z / 極半徑)² = 1 的交點，取朝向太陽的一側
  const flattening = 1 / POLAR_RATIO ** 2;
  const a = cosD ** 2 + sinD ** 2 * flattening;
  const b = v * sinD * cosD * (flattening - 1);
  const c = v ** 2 * (sinD ** 2 + cosD ** 2 * flattening) + u ** 2 - 1;
  const zeta = (Math.sqrt(Math.max(0, b ** 2 - a * c)) - b) / a;

  const meridian = zeta * cosD - v * sinD;
  const north = zeta * sinD + v * cosD;
  const longitude = (Math.atan2(u, meridian) - mu) / RADIANS;
  return {
    isOnEarth,
    zeta,
    latitude: Math.atan2(north * flattening, Math.hypot(u, meridian)) / RADIANS,
    longitude: longitude - 360 * Math.round(longitude / 360),
  };
}

/** 影錐邊緣在地面的位置；angle 由基本平面的北方往東量（弧度） */
export function getShadowEdge(
  elements: BesselianElements,
  hours: number,
  shadow: "penumbra" | "umbra",
  angle: number,
) {
  const moment = getMoment(elements, hours);
  const [radius, slope] =
    shadow === "penumbra" ? [moment.l1, elements.tanF1] : [moment.l2, elements.tanF2];
  // 影錐的粗細隨地面高度改變，迭代幾次即收斂
  let point = projectToGround(moment, moment.x, moment.y);
  for (let step = 0; step < 4; step += 1) {
    const size = Math.abs(radius - point.zeta * slope);
    point = projectToGround(
      moment,
      moment.x + size * Math.sin(angle),
      moment.y + size * Math.cos(angle),
    );
  }
  return point;
}

/** 半影或本影在地面的外框；完全沒有碰到地球時為空陣列 */
export function getShadowOutline(
  elements: BesselianElements,
  hours: number,
  shadow: "penumbra" | "umbra",
): GeoPoint[] {
  const points = Array.from({ length: OUTLINE_POINTS }, (_, index) =>
    getShadowEdge(elements, hours, shadow, (index / OUTLINE_POINTS) * 2 * Math.PI),
  );
  return points.some(({ isOnEarth }) => isOnEarth) ? points : [];
}

/** 月影軸線落在地面的位置，也就是中心線在這一刻的位置；軸線沒有碰到地球時 isOnEarth 為 false */
export function getAxisPoint(elements: BesselianElements, hours: number) {
  const moment = getMoment(elements, hours);
  return projectToGround(moment, moment.x, moment.y);
}

// --- 任意地點 ---

// 與 astronomy-engine 的 "normal" 相同的大氣折射，日出日落的判斷才會一致
function addRefraction(altitude: number): number {
  const angle = Math.max(altitude, -1);
  const refraction = 1.02 / Math.tan((angle + 10.3 / (angle + 5.11)) * RADIANS) / 60;
  return altitude + (altitude < -1 ? (refraction * (altitude + 90)) / 89 : refraction);
}

/** 建立觀測者在任一時刻的所見；separation 是觀測者與月影軸線的距離，penumbra 與 umbra 是當地高度的影錐半徑 */
export function createObserver(
  elements: BesselianElements,
  { latitude, longitude }: Pick<GeoPoint, "latitude" | "longitude">,
) {
  const sinLatitude = Math.sin(latitude * RADIANS);
  const cosLatitude = Math.cos(latitude * RADIANS);
  // 大地緯度換算為地心座標
  const scale = 1 / Math.hypot(cosLatitude, POLAR_RATIO * sinLatitude);
  const toAxis = cosLatitude * scale;
  const toEquator = sinLatitude * scale * POLAR_RATIO ** 2;

  return (hours: number) => {
    const { x, y, sinD, cosD, mu, l1, l2 } = getMoment(elements, hours);
    const hourAngle = mu + longitude * RADIANS;
    const cosHour = Math.cos(hourAngle);
    const u = x - toAxis * Math.sin(hourAngle);
    const v = y - (toEquator * cosD - toAxis * sinD * cosHour);
    const zeta = toEquator * sinD + toAxis * cosD * cosHour;
    const sinAltitude = sinLatitude * sinD + cosLatitude * cosD * cosHour;
    return {
      u,
      v,
      separation: Math.hypot(u, v),
      penumbra: l1 - zeta * elements.tanF1,
      umbra: l2 - zeta * elements.tanF2,
      altitude: addRefraction(Math.asin(Math.min(1, Math.max(-1, sinAltitude))) / RADIANS),
    };
  };
}

type Observer = ReturnType<typeof createObserver>;

/** 太陽圓盤被遮住的面積比例；日月的視半徑由影錐半徑換算 */
function getObscuration({ separation, penumbra, umbra }: ReturnType<Observer>): number {
  const sunRadius = (penumbra + umbra) / 2;
  const moonRadius = (penumbra - umbra) / 2;
  if (separation >= penumbra) {
    return 0;
  }
  if (separation <= Math.abs(umbra)) {
    return Math.min(1, (moonRadius / sunRadius) ** 2);
  }
  // 兩圓重疊部分為兩個弓形，以公共弦到太陽中心的距離分界
  const sunToChord = (sunRadius ** 2 - moonRadius ** 2 + separation ** 2) / (2 * separation);
  const moonToChord = separation - sunToChord;
  const overlap =
    sunRadius ** 2 * Math.acos(sunToChord / sunRadius) +
    moonRadius ** 2 * Math.acos(moonToChord / moonRadius) -
    separation * Math.sqrt(sunRadius ** 2 - sunToChord ** 2);
  return overlap / (Math.PI * sunRadius ** 2);
}

/** 觀測者最接近月影軸線的時刻 */
function getLocalPeak(observe: Observer): number {
  const step = 0.01;
  let hours = 0;
  for (let iteration = 0; iteration < 10; iteration += 1) {
    const { u, v } = observe(hours);
    const before = observe(hours - step);
    const after = observe(hours + step);
    const speedU = (after.u - before.u) / (2 * step);
    const speedV = (after.v - before.v) / (2 * step);
    hours -= (u * speedU + v * speedV) / (speedU ** 2 + speedV ** 2);
  }
  return hours;
}

/** 以二分法找出條件由成立變成不成立的時刻，誤差遠小於 0.1 秒 */
function findChange(isInside: (hours: number) => boolean, inside: number, outside: number): number {
  for (let step = 0; step < 24; step += 1) {
    const middle = (inside + outside) / 2;
    if (isInside(middle)) {
      inside = middle;
    } else {
      outside = middle;
    }
  }
  return inside;
}

/** begin 至 end 期間太陽在地平線上的各段起訖 */
function getDaylight(observe: Observer, begin: number, end: number) {
  const isUp = (hours: number) => observe(hours).altitude > 0;
  const periods: { begin: number; end: number }[] = [];
  const steps = Math.ceil((end - begin) / HORIZON_STEP);
  let previous = begin;
  let periodBegin = isUp(begin) ? begin : undefined;
  for (let step = 1; step <= steps; step += 1) {
    const hours = begin + ((end - begin) * step) / steps;
    if (periodBegin === undefined) {
      if (isUp(hours)) {
        periodBegin = findChange(isUp, hours, previous);
      }
    } else if (!isUp(hours)) {
      periods.push({ begin: periodBegin, end: findChange(isUp, previous, hours) });
      periodBegin = undefined;
    }
    previous = hours;
  }
  if (periodBegin !== undefined) {
    periods.push({ begin: periodBegin, end });
  }
  return periods;
}

/** 任意地點看到的日食，海拔以 0 計 */
export function getLocalCircumstances(
  elements: BesselianElements,
  latitude: number,
  longitude: number,
): LocalCircumstances {
  const observe = createObserver(elements, { latitude, longitude });
  const localPeak = getLocalPeak(observe);
  const closest = observe(localPeak);
  const outside: LocalCircumstances = { kind: "none", isNight: closest.altitude <= 0 };
  if (closest.separation >= closest.penumbra) {
    return outside;
  }

  const isPartial = (hours: number) => {
    const { separation, penumbra } = observe(hours);
    return separation < penumbra;
  };
  const begin = findChange(isPartial, localPeak, localPeak - MAX_PARTIAL_HOURS);
  const end = findChange(isPartial, localPeak, localPeak + MAX_PARTIAL_HOURS);

  // 遮蔽比例在食甚前遞增、食甚後遞減，每段可見期間的最大值就在最接近食甚的時刻
  const [best] = getDaylight(observe, begin, end)
    .map((period) => {
      const hours = Math.min(Math.max(localPeak, period.begin), period.end);
      return { period, hours, obscuration: getObscuration(observe(hours)) };
    })
    .sort((a, b) => b.obscuration - a.obscuration);
  if (!best) {
    return { kind: "none", isNight: true };
  }
  if (best.obscuration < MIN_VISIBLE_OBSCURATION) {
    return outside;
  }

  const peak = Date.parse(elements.peak);
  const toTime = (hours: number) => peak + hours * HOUR;
  const view: LocalView = {
    kind: "partial",
    obscuration: best.obscuration,
    begin: toTime(begin),
    end: toTime(end),
    peak: toTime(best.hours),
    visibleBegin: toTime(best.period.begin),
    visibleEnd: toTime(best.period.end),
    altitude: Math.max(0, observe(best.hours).altitude),
  };

  const isCentral = (hours: number) => {
    const { separation, umbra } = observe(hours);
    return separation < Math.abs(umbra);
  };
  if (isCentral(localPeak)) {
    const totalBegin = findChange(isCentral, localPeak, localPeak - MAX_CENTRAL_HOURS);
    const totalEnd = findChange(isCentral, localPeak, localPeak + MAX_CENTRAL_HOURS);
    if (observe(totalBegin).altitude > 0 || observe(totalEnd).altitude > 0) {
      view.kind = closest.umbra < 0 ? "total" : "annular";
      view.totalBegin = toTime(totalBegin);
      view.totalEnd = toTime(totalEnd);
    }
  }
  return view;
}

/** 地球從哪一刻起、到哪一刻止碰到月影，以離食甚的小時數表示 */
function getShadowPeriod(elements: BesselianElements, getRadius: (moment: Moment) => number) {
  // 月影邊緣到地球邊緣的距離，碰到時為負；地球略扁，南北方向要換算
  const isTouching = (hours: number) => {
    const moment = getMoment(elements, hours);
    const flattened = Math.hypot(moment.sinD, POLAR_RATIO * moment.cosD);
    return Math.hypot(moment.x, moment.y / flattened) < 1 + getRadius(moment);
  };
  return {
    begin: findChange(isTouching, 0, -MAX_GLOBAL_HOURS),
    end: findChange(isTouching, 0, MAX_GLOBAL_HOURS),
  };
}

/** 全球最早與最晚看得到日食、全食或環食的時刻（毫秒）；central 為 false 時沒有全食與環食 */
export function getGlobalContacts(elements: BesselianElements, isCentral: boolean) {
  const peak = Date.parse(elements.peak);
  const toTimes = ({ begin, end }: { begin: number; end: number }) => ({
    begin: peak + begin * HOUR,
    end: peak + end * HOUR,
  });
  return {
    partial: toTimes(getShadowPeriod(elements, ({ l1 }) => l1)),
    central: isCentral ? toTimes(getShadowPeriod(elements, ({ l2 }) => Math.abs(l2))) : null,
  };
}
