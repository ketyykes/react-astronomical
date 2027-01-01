import {
  type AstroTime,
  Body,
  GeoMoon,
  GeoVector,
  KM_PER_AU,
  MakeTime,
  Observer,
  ObserverVector,
  Refraction,
  RotateVector,
  Rotation_EQJ_EQD,
  Rotation_EQJ_HOR,
  RotationAxis,
  Search,
  Vector,
  VectorObserver,
} from "astronomy-engine";

import type { Eclipse, LunarEclipse, SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import type { City, CityId } from "@/lib/cities";
import { type EclipseType, getBestTime, getFullSeconds, isPeakHidden } from "@/lib/eclipse-format";

export type SimulationEventKey = "peak" | keyof LunarEclipse["contacts"];

export interface SimulationFrame {
  time: string;
  // 日食為月球中心相對太陽中心，月食為地影中心相對月球中心；
  // x 向右為方位角增加的方向，y 向上為天頂方向，單位為被遮天體的視半徑
  x: number;
  y: number;
  // 被遮住的面積比例（0–1）；月食只計本影
  coverage: number;
  // 被遮天體的仰角（度），含大氣折射，與專頁其他仰角及目錄的日出日落一致；地平線下為負值
  altitude: number;
  // 天球北方在畫面上的方向，由上方順時針量（度）
  north: number;
}

/** 天體的朝向；tilt 是自轉軸北極相對天球北方，順時針量（度） */
export interface BodyAxis {
  tilt: number;
}

export interface EclipseSimulation {
  type: Eclipse["type"];
  // greatest 為日食的食甚地點，或月食食甚時月亮高掛的地點
  viewpoint: "city" | "greatest";
  location: { latitude: number; longitude: number };
  // 遮蔽者（日食為月球、月食為地球本影）在 peakIndex 時的半徑，單位為被遮天體（日食為太陽、月食為月球）的視半徑
  coverRadius: number;
  // 只有月食提供，單位同上
  penumbraRadius?: number;
  // 月面的朝向與正中央的月面經緯度（度），依觀測地點計算
  moon: BodyAxis & { longitude: number; latitude: number };
  // 只有日食提供
  sun?: BodyAxis;
  // 食甚；食甚在地平線下時為看得到的時段中最精彩的時刻
  peakIndex: number;
  // 影格間隔不完全相等，讓每個接觸時刻都有對應的影格
  frames: SimulationFrame[];
  // 依時間排序；資料沒有當地食甚時刻（食甚在地平線下）時不含 peak
  events: { key: SimulationEventKey; index: number }[];
}

type Location = EclipseSimulation["location"];

/** 以哪裡的視角、呈現哪段時間；時刻為毫秒 */
interface Viewing {
  viewpoint: EclipseSimulation["viewpoint"];
  location: Location;
  best: number;
  events: { key: SimulationEventKey; time: number }[];
}

interface Sample {
  x: number;
  y: number;
  coverRadius: number;
  penumbraRadius?: number;
  coverage: number;
  altitude: number;
  north: number;
}

// 同一地點的日食由初虧到食甚、食甚到復圓都不到 3 小時
const CONTACT_WINDOW = 3 * 3_600_000;
const FRAME_INTERVALS = 88;
const MARGIN_RATIO = 0.04;

// 半徑（公里）。日食與 eclipse-catalog-builder.ts 相同，地影採用 astronomy-engine 的數值，結果才會與目錄一致
const ECLIPSED_SUN_RADIUS = 695_990;
const ECLIPSING_MOON_RADIUS = 1736.65;
const SUN_RADIUS = 695_700;
const MOON_MEAN_RADIUS = 1737.4;
// 平均半徑 6371 公里，加上會加大地影的 88 公里大氣
const EARTH_SHADOW_RADIUS = 6459;

function round(value: number, digits: number): number {
  // 加 0 可將 -0 轉為 0
  return Number(value.toFixed(digits)) + 0;
}

function toIsoSeconds(time: number): string {
  return new Date(time).toISOString().replace(".000Z", "Z");
}

function subtract(a: Vector, b: Vector): Vector {
  return new Vector(a.x - b.x, a.y - b.y, a.z - b.z, a.t);
}

function scale(vector: Vector, factor: number): Vector {
  return new Vector(vector.x * factor, vector.y * factor, vector.z * factor, vector.t);
}

function dot(a: Vector, b: Vector): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** 半徑為 1 的圓被半徑 coverRadius 的圓遮住的面積比例 */
function getCoverage(coverRadius: number, distance: number): number {
  if (distance >= 1 + coverRadius) {
    return 0;
  }
  if (distance <= Math.abs(1 - coverRadius)) {
    return Math.min(1, coverRadius ** 2);
  }
  // 兩圓重疊部分為兩個弓形，以公共弦分界
  const bodyToChord = (1 - coverRadius ** 2 + distance ** 2) / (2 * distance);
  const coverToChord = distance - bodyToChord;
  const overlap =
    Math.acos(bodyToChord) +
    coverRadius ** 2 * Math.acos(coverToChord / coverRadius) -
    distance * Math.sqrt(1 - bodyToChord ** 2);
  return overlap / Math.PI;
}

/**
 * 將垂直於視線的位移投影到面向 body 時的右方與上方。
 * 兩個向量皆為地平座標（x 北、y 西、z 天頂）；以向量計算可避開方位角跨 360 度與天頂附近的問題
 */
function projectOffset(body: Vector, offset: Vector) {
  const direction = scale(body, 1 / body.Length());
  // 視線與天頂方向的夾角正弦，天體恰在天頂時沒有唯一的上方
  const horizontal = Math.max(Math.hypot(direction.x, direction.y), 1e-9);
  return {
    x: (offset.x * direction.y - offset.y * direction.x) / horizontal,
    y: (offset.z - dot(offset, direction) * direction.z) / horizontal,
  };
}

/** 某個方向（例如北極）在 body 附近的畫面上指向哪裡，由上方順時針量（度） */
function getScreenAngle(body: Vector, direction: Vector): number {
  const { x, y } = projectOffset(body, direction);
  return (Math.atan2(x, y) * 180) / Math.PI;
}

function getNorth(body: Vector, time: AstroTime, observer: Observer): number {
  const north = new Vector(0, 0, 1, time);
  return getScreenAngle(body, RotateVector(Rotation_EQJ_HOR(time, observer), north));
}

function normalizeDegrees(degrees: number): number {
  return degrees - 360 * Math.round(degrees / 360);
}

/** 太陽或月球的自轉軸相對天球北方的角度；食的幾小時內幾乎不變 */
function getTilt(
  body: Body.Sun | Body.Moon,
  position: Vector,
  time: AstroTime,
  observer: Observer,
) {
  const rotation = Rotation_EQJ_HOR(time, observer);
  const pole = RotateVector(rotation, RotationAxis(body, time).north);
  const local = RotateVector(rotation, position);
  return normalizeDegrees(getScreenAngle(local, pole) - getNorth(local, time, observer));
}

/** 觀測地點看到的月面正中央：由月球指向觀測者的方向換算成月面經緯度 */
function getMoonFace(toMoon: Vector, time: AstroTime) {
  const { north, spin } = RotationAxis(Body.Moon, time);
  const view = scale(toMoon, -1 / toMoon.Length());
  // 月球赤道與天球赤道的交點，本初子午線由此往東 spin 度
  const length = Math.hypot(north.x, north.y);
  const node = new Vector(-north.y / length, north.x / length, 0, time);
  const east = new Vector(
    north.y * node.z - north.z * node.y,
    north.z * node.x - north.x * node.z,
    north.x * node.y - north.y * node.x,
    time,
  );
  const longitude = (Math.atan2(dot(view, east), dot(view, node)) * 180) / Math.PI - spin;
  return {
    longitude: normalizeDegrees(longitude),
    latitude: (Math.asin(dot(view, north)) * 180) / Math.PI,
  };
}

function getAltitude(body: Vector): number {
  const altitude = Math.asin(body.z / body.Length()) * (180 / Math.PI);
  return altitude + Refraction("normal", altitude);
}

function getSolarSample(time: AstroTime, observer: Observer): Sample {
  const place = ObserverVector(time, observer, false);
  const rotation = Rotation_EQJ_HOR(time, observer);
  const sun = RotateVector(rotation, subtract(GeoVector(Body.Sun, time, true), place));
  const moon = RotateVector(rotation, subtract(GeoMoon(time), place));

  // 以角半徑與角距離計算，並把月球放到與太陽相同的方向球面上
  const sunRadius = Math.asin(ECLIPSED_SUN_RADIUS / KM_PER_AU / sun.Length());
  const moonRadius = Math.asin(ECLIPSING_MOON_RADIUS / KM_PER_AU / moon.Length());
  const offset = subtract(scale(moon, 1 / moon.Length()), scale(sun, 1 / sun.Length()));
  const { x, y } = projectOffset(sun, scale(offset, 1 / sunRadius));
  const coverRadius = moonRadius / sunRadius;

  return {
    x,
    y,
    coverRadius,
    coverage: getCoverage(coverRadius, offset.Length() / sunRadius),
    altitude: getAltitude(sun),
    north: getNorth(sun, time, observer),
  };
}

/** 地影相對月球的位置與大小，長度以月球半徑為單位；各地看到的都相同 */
function getShadow(time: AstroTime) {
  const moon = GeoMoon(time);
  const sun = GeoVector(Body.Sun, time, true);
  // 地影軸線由地心指向太陽的反方向，取軸線上最接近月球的一點作為影子中心；
  // 影子與月球距離相同，視差也相同，因此相對位移可直接用地心座標
  const along = -dot(moon, sun) / dot(sun, sun);
  const offset = scale(subtract(scale(sun, -along), moon), KM_PER_AU / MOON_MEAN_RADIUS);
  const umbra = SUN_RADIUS - (1 + along) * (SUN_RADIUS - EARTH_SHADOW_RADIUS);
  const penumbra = (1 + along) * (SUN_RADIUS + EARTH_SHADOW_RADIUS) - SUN_RADIUS;
  const coverRadius = umbra / MOON_MEAN_RADIUS;

  return {
    moon,
    offset,
    coverRadius,
    penumbraRadius: penumbra / MOON_MEAN_RADIUS,
    coverage: getCoverage(coverRadius, offset.Length()),
  };
}

/** 所選城市看得到的時段中，月面進入地球本影的最大比例（0–1） */
export function getVisibleLunarObscuration(eclipse: LunarEclipse, cityId: CityId): number {
  const view = eclipse.cities[cityId];
  const best = getBestTime(eclipse, cityId);
  // 看得到食甚或一部分全食時，最大比例與全球相同
  if (
    !view ||
    best.getTime() === Date.parse(eclipse.peak) ||
    getFullSeconds(eclipse.contacts, view) > 0
  ) {
    return eclipse.obscuration;
  }
  return round(getShadow(MakeTime(best)).coverage, 4);
}

/** 所選城市看到的類型與最大遮蔽比例，可能與全球不同；只能用在該城市看得到的日月食 */
export function getLocalEclipse(
  eclipse: Eclipse,
  cityId: CityId,
): EclipseType & { obscuration: number } {
  if (eclipse.type === "solar") {
    const { kind, obscuration } = eclipse.cities[cityId]!;
    return { type: "solar", kind, obscuration };
  }
  // 全食時月亮在地平線下的，只能算月偏食
  const isTotalityHidden =
    eclipse.kind === "total" && getFullSeconds(eclipse.contacts, eclipse.cities[cityId]!) === 0;
  return {
    type: "lunar",
    kind: isTotalityHidden ? "partial" : eclipse.kind,
    obscuration: getVisibleLunarObscuration(eclipse, cityId),
  };
}

function getLunarSample(time: AstroTime, observer: Observer): Sample {
  const { moon, offset, ...shadow } = getShadow(time);
  const rotation = Rotation_EQJ_HOR(time, observer);
  const localMoon = RotateVector(rotation, subtract(moon, ObserverVector(time, observer, false)));

  return {
    ...projectOffset(localMoon, RotateVector(rotation, offset)),
    ...shadow,
    altitude: getAltitude(localMoon),
    north: getNorth(localMoon, time, observer),
  };
}

function getEvents(times: Partial<Record<SimulationEventKey, string>>): Viewing["events"] {
  return Object.entries(times)
    .filter((entry): entry is [SimulationEventKey, string] => entry[1] !== undefined)
    .map(([key, iso]) => ({ key, time: Date.parse(iso) }))
    .sort((a, b) => a.time - b.time);
}

/** 目錄沒有食甚地點的接觸時刻，由兩圓外切（初虧、復圓）與內切（食既、生光）求得 */
function getGreatestContacts(best: number, observer: Observer) {
  const findContact = (limit: (coverRadius: number) => number, direction: 1 | -1) => {
    // Search 只找由負轉正的時刻：食甚前兩圓接近、食甚後遠離
    const getGap = (time: AstroTime) => {
      const { x, y, coverRadius } = getSolarSample(time, observer);
      return direction * (Math.hypot(x, y) - limit(coverRadius));
    };
    const outer = new Date(best + direction * CONTACT_WINDOW);
    const [from, to] = direction === 1 ? [new Date(best), outer] : [outer, new Date(best)];
    const time = Search(getGap, MakeTime(from), MakeTime(to));
    return time ? toIsoSeconds(Math.round(time.date.getTime() / 1000) * 1000) : undefined;
  };
  const outside = (coverRadius: number) => 1 + coverRadius;
  const inside = (coverRadius: number) => Math.abs(1 - coverRadius);

  return {
    partialBegin: findContact(outside, -1),
    totalBegin: findContact(inside, -1),
    totalEnd: findContact(inside, 1),
    partialEnd: findContact(outside, 1),
  };
}

function getSolarViewing(eclipse: SolarEclipse, city: City): Viewing | null {
  const cityView = eclipse.cities[city.id];
  if (cityView) {
    const { begin, totalBegin, peak, totalEnd, end } = cityView;
    return {
      viewpoint: "city",
      location: { latitude: city.latitude, longitude: city.longitude },
      best: Date.parse(peak),
      events: getEvents({
        partialBegin: begin,
        totalBegin,
        peak: isPeakHidden(cityView) ? undefined : peak,
        totalEnd,
        partialEnd: end,
      }),
    };
  }

  if (!eclipse.greatest) {
    return null;
  }
  const { latitude, longitude } = eclipse.greatest;
  const best = Date.parse(eclipse.peak);
  const observer = new Observer(latitude, longitude, 0);
  const contacts = getGreatestContacts(best, observer);
  return {
    viewpoint: "greatest",
    location: { latitude, longitude },
    best,
    events: getEvents({ ...contacts, peak: eclipse.peak }),
  };
}

/** 當時月亮位於正南方、仰角 60 度的地點；不選月亮正下方，因為經過天頂前後畫面會急速翻轉 */
function getMoonlitLocation(date: Date): Location {
  const { latitude, longitude } = VectorObserver(
    RotateVector(Rotation_EQJ_EQD(date), GeoMoon(date)),
    true,
  );
  return { latitude: round(latitude + 30, 2), longitude: round(longitude, 2) };
}

function getLunarViewing(eclipse: LunarEclipse, city: City): Viewing {
  const { penumbralBegin, partialBegin, totalBegin, totalEnd, partialEnd, penumbralEnd } =
    eclipse.contacts;
  const events = getEvents(
    eclipse.kind === "penumbral"
      ? { penumbralBegin, peak: eclipse.peak, penumbralEnd }
      : { partialBegin, totalBegin, peak: eclipse.peak, totalEnd, partialEnd },
  );
  const best = getBestTime(eclipse, city.id);

  if (eclipse.cities[city.id]) {
    return {
      viewpoint: "city",
      location: { latitude: city.latitude, longitude: city.longitude },
      best: best.getTime(),
      events,
    };
  }
  return {
    viewpoint: "greatest",
    location: getMoonlitLocation(best),
    best: best.getTime(),
    events,
  };
}

/** 將接觸時刻之間各自等分，時間總長約分成 FRAME_INTERVALS 格，每段至少一格 */
function getFrameTimes(keyTimes: number[]): number[] {
  const begin = Math.min(...keyTimes);
  const end = Math.max(...keyTimes);
  const margin = (end - begin) * MARGIN_RATIO;
  const bounds = [...new Set([begin - margin, ...keyTimes, end + margin])].sort((a, b) => a - b);
  const interval = (end - begin + 2 * margin) / FRAME_INTERVALS;

  const times = bounds.slice(1).flatMap((bound, index) => {
    const from = bounds[index];
    const count = Math.max(1, Math.round((bound - from) / interval));
    return Array.from({ length: count }, (_, step) => from + ((bound - from) * step) / count);
  });
  return [...times, end + margin].map((time) => Math.round(time / 1000) * 1000);
}

/** 食相模擬的影格；日偏食沒有食甚地點，所選城市又看不到時為 null */
export function getEclipseSimulation(eclipse: Eclipse, city: City): EclipseSimulation | null {
  const viewing =
    eclipse.type === "solar" ? getSolarViewing(eclipse, city) : getLunarViewing(eclipse, city);
  if (!viewing) {
    return null;
  }

  const { viewpoint, location, best, events } = viewing;
  const observer = new Observer(location.latitude, location.longitude, 0);
  const getSample = eclipse.type === "solar" ? getSolarSample : getLunarSample;
  const times = getFrameTimes([best, ...events.map(({ time }) => time)]);
  const samples = times.map((time) => getSample(MakeTime(new Date(time)), observer));
  const peakIndex = times.indexOf(best);
  const { coverRadius, penumbraRadius } = samples[peakIndex];

  const peakTime = MakeTime(new Date(times[peakIndex]));
  const place = ObserverVector(peakTime, observer, false);
  const toMoon = subtract(GeoMoon(peakTime), place);
  const face = getMoonFace(toMoon, peakTime);

  // 接觸時刻只到秒，月球半徑取法也略有不同，邊界上可能差一絲；全食階段（遮蔽者較大）一律視為完全遮住
  const totalBegin = events.find(({ key }) => key === "totalBegin")?.time ?? Infinity;
  const totalEnd = events.find(({ key }) => key === "totalEnd")?.time ?? -Infinity;
  const isTotal = (time: number) => coverRadius >= 1 && time >= totalBegin && time <= totalEnd;

  return {
    type: eclipse.type,
    viewpoint,
    location,
    coverRadius: round(coverRadius, 4),
    ...(penumbraRadius !== undefined && { penumbraRadius: round(penumbraRadius, 4) }),
    moon: {
      tilt: round(getTilt(Body.Moon, toMoon, peakTime, observer), 1),
      longitude: round(face.longitude, 2),
      latitude: round(face.latitude, 2),
    },
    ...(eclipse.type === "solar" && {
      sun: {
        tilt: round(
          getTilt(
            Body.Sun,
            subtract(GeoVector(Body.Sun, peakTime, true), place),
            peakTime,
            observer,
          ),
          1,
        ),
      },
    }),
    peakIndex,
    frames: samples.map(({ x, y, coverage, altitude, north }, index) => ({
      time: toIsoSeconds(times[index]),
      // 一格到下一格月亮只移動約 0.05，鑽石環只差 0.001，因此多取一位
      x: round(x, 4),
      y: round(y, 4),
      coverage: isTotal(times[index]) ? 1 : round(coverage, 4),
      altitude: round(altitude, 1),
      north: round(north, 1),
    })),
    events: events.map(({ key, time }) => ({ key, index: times.indexOf(time) })),
  };
}
