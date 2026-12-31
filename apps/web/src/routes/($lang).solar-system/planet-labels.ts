import type { SolarSystemPlanetId } from "@/lib/astronomy/solar-system";

import { type MapPlanet, type MapPoint, RING_RADIUS } from "./map-scale";

// 字級以圖的座標為單位，圖的寬度不同時各用一組
export const LABEL_FONT_SIZES = { narrow: 7.4, wide: 4.6 };

type Leader = [MapPoint, MapPoint];

export interface PlanetLabel extends MapPoint {
  id: SolarSystemPlanetId;
  text: string;
  // 名稱離圓點較遠時，從圓點連到名稱的引線
  leader: Leader | null;
  // 離最理想的位置多遠，以轉動的度數計
  cost: number;
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// 內側行星擠在一起，名稱一律移到這個半徑以外；壓縮距離時在火星與木星的軌道之間
const INNER_LABEL_RADIUS = 26;
// 同一個方向擠了好幾顆時，名稱可以再往外一排；換排相當於轉動這麼多度，近的優先
const OUTER_ROW_COST = 40;
// 名稱與外圈的距離
const RING_MARGIN = 1.5;
const LABEL_GAP = 1.8;
const LEADER_GAP = 0.8;
// 引線與別的圓點至少隔這麼遠，才看得出指的是哪一顆
const LEADER_CLEARANCE = 0.8;
const MIN_LEADER_LENGTH = 4;
// 找位置時每次轉動的角度（度）
const INNER_STEP = 3;
const OUTER_STEP = 22.5;
// 名稱從上一個影格的位置每移動一個單位，相當於多轉這麼多度；播放時才會優先留在原處，不在兩邊來回跳
const MOVE_COST = 2;
// 移動不超過這個距離算是留在原處
const STAY_DISTANCE = 3.5;
// 換到新位置時要多留的空間，才不會馬上又被擠走；留在原處時只要沒有真的碰到就好
const MOVE_MARGIN = 1.5;
// 轉超過這個角度後引線會繞到太陽另一側，代價加重
const FAR_TURN = 60;
const FAR_TURN_WEIGHT = 5;

/** 伺服器無法量測文字，以字寬估計：中文為全形，拉丁字母取 B612 的偏寬值 */
export function estimateWidth(text: string, fontSize: number): number {
  return [...text].reduce((sum, char) => sum + (char > "\u2e7f" ? 1 : 0.62), 0) * fontSize;
}

/** x、y 為文字的中心 */
export function getLabelBox({ text, x, y }: PlanetLabel, fontSize: number): Box {
  // 左右多留一點，相鄰的名稱才不會連成一串
  const halfWidth = estimateWidth(text, fontSize) / 2 + fontSize * 0.15;
  const halfHeight = fontSize * 0.6;
  return { left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight };
}

export function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function getDotBox({ x, y, radius }: MapPoint & { radius: number }): Box {
  return { left: x - radius, right: x + radius, top: y - radius, bottom: y + radius };
}

// 方框離圓心最遠的角
function getReach({ left, right, top, bottom }: Box): number {
  return Math.hypot(
    Math.max(Math.abs(left), Math.abs(right)),
    Math.max(Math.abs(top), Math.abs(bottom)),
  );
}

function getDistanceToSegment(point: MapPoint, [from, to]: Leader): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const ratio = ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy);
  const clamped = Math.min(Math.max(ratio, 0), 1);
  return Math.hypot(point.x - from.x - clamped * dx, point.y - from.y - clamped * dy);
}

function crossesBox([from, to]: Leader, box: Box): boolean {
  const steps = 12;
  return Array.from({ length: steps + 1 }, (_, i) => i / steps).some((ratio) => {
    const x = from.x + (to.x - from.x) * ratio;
    const y = from.y + (to.y - from.y) * ratio;
    return x > box.left && x < box.right && y > box.top && y < box.bottom;
  });
}

function crosses([a, b]: Leader, [c, d]: Leader): boolean {
  const getSide = (p: MapPoint, q: MapPoint, r: MapPoint) =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return getSide(a, b, c) !== getSide(a, b, d) && getSide(c, d, a) !== getSide(c, d, b);
}

// 依序為 0、+1、-1、+2、-2……，先試最靠近原方向的位置
function getTurns(step: number): number[] {
  const count = Math.floor(180 / step);
  return [0, ...Array.from({ length: count }, (_, i) => [(i + 1) * step, -(i + 1) * step]).flat()];
}

function getTurnCost(turn: number): number {
  return Math.abs(turn) + Math.max(Math.abs(turn) - FAR_TURN, 0) * (FAR_TURN_WEIGHT - 1);
}

/** 名稱放在 origin 的 angle 方向，邊緣與 origin 相隔 distance；角度連續變化時位置也連續 */
function placeAt(origin: MapPoint, angle: number, distance: number, text: string, size: number) {
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };
  const offset =
    distance +
    (Math.abs(direction.x) * estimateWidth(text, size)) / 2 +
    (Math.abs(direction.y) * size) / 2;
  return { x: origin.x + direction.x * offset, y: origin.y + direction.y * offset };
}

function getCandidates(planet: MapPlanet, text: string, fontSize: number): PlanetLabel[] {
  const { id, x, y, radius } = planet;
  const outward = Math.atan2(y, x);
  const distance = Math.hypot(x, y);
  const toAngle = (turn: number) => outward + (turn * Math.PI) / 180;

  if (distance + radius > INNER_LABEL_RADIUS) {
    return getTurns(OUTER_STEP).map((turn) => ({
      id,
      text,
      leader: null,
      cost: Math.abs(turn),
      ...placeAt(planet, toAngle(turn), radius + LABEL_GAP, text, fontSize),
    }));
  }

  const center = { x: 0, y: 0 };
  const rows = [
    { labelRadius: INNER_LABEL_RADIUS, cost: 0 },
    { labelRadius: INNER_LABEL_RADIUS + fontSize * 1.3, cost: OUTER_ROW_COST },
  ];
  const options = rows.flatMap(({ labelRadius, cost }) =>
    getTurns(INNER_STEP).map((turn) => ({ labelRadius, turn, cost: getTurnCost(turn) + cost })),
  );
  options.sort((a, b) => a.cost - b.cost);
  return options.map(({ labelRadius, turn, cost }) => {
    const angle = toAngle(turn);
    const end = {
      x: Math.cos(angle) * (labelRadius - LEADER_GAP),
      y: Math.sin(angle) * (labelRadius - LEADER_GAP),
    };
    const length = Math.hypot(end.x - x, end.y - y);
    const start = {
      x: x + ((end.x - x) / length) * (radius + LEADER_GAP),
      y: y + ((end.y - y) / length) * (radius + LEADER_GAP),
    };
    return {
      id,
      text,
      leader: length - radius > MIN_LEADER_LENGTH ? [start, end] : null,
      cost,
      ...placeAt(center, angle, labelRadius, text, fontSize),
    };
  });
}

/**
 * 替每顆行星的名稱找位置，避開圓點、引線與其他名稱；八個名稱一定都會顯示。
 * 由外往內放：外側的位置固定，內側的才有空間讓開。previous 是上一個影格的結果，盡量留在原處。
 */
export function placePlanetLabels(
  planets: MapPlanet[],
  texts: Record<SolarSystemPlanetId, string>,
  sunRadius: number,
  fontSize: number,
  previous: PlanetLabel[] = [],
): PlanetLabel[] {
  const dots = [...planets, { id: "sun", x: 0, y: 0, radius: sunRadius }].map((dot) => ({
    ...dot,
    box: getDotBox(dot),
  }));
  const placed: PlanetLabel[] = [];
  const boxes: Box[] = [];
  const leaders: Leader[] = [];

  function hasRoom(label: PlanetLabel, margin: number): boolean {
    const { left, right, top, bottom } = getLabelBox(label, fontSize);
    const box = {
      left: left - margin,
      right: right + margin,
      top: top - margin,
      bottom: bottom + margin,
    };
    return (
      getReach(box) <= RING_RADIUS - RING_MARGIN &&
      !dots.some((dot) => overlaps(box, dot.box)) &&
      !boxes.some((other) => overlaps(box, other)) &&
      !leaders.some((leader) => crossesBox(leader, box))
    );
  }

  function hasClearLeader({ id, leader }: PlanetLabel, clearance: number): boolean {
    return (
      !leader ||
      (!dots.some(
        (dot) => dot.id !== id && getDistanceToSegment(dot, leader) < dot.radius + clearance,
      ) &&
        !boxes.some((box) => crossesBox(leader, box)) &&
        !leaders.some((other) => crosses(leader, other)))
    );
  }

  for (const planet of [...planets].reverse()) {
    const candidates = getCandidates(planet, texts[planet.id], fontSize);
    const last = previous.find(({ id }) => id === planet.id);
    const options = candidates.map((label) => {
      const move = last ? Math.hypot(label.x - last.x, label.y - last.y) : 0;
      return { label, move, cost: label.cost + move * MOVE_COST };
    });
    if (last) {
      options.sort((a, b) => a.cost - b.cost);
    }
    const free = options.find(({ label, move }) => {
      const isStaying = move <= STAY_DISTANCE;
      return (
        hasClearLeader(label, last && isStaying ? 0 : LEADER_CLEARANCE) &&
        hasRoom(label, isStaying ? 0 : MOVE_MARGIN)
      );
    });
    // 真實距離時內側行星可能疊在一起，引線無法完全避開，至少名稱不重疊
    const { label } = free ?? options.find((option) => hasRoom(option.label, 0)) ?? options[0];
    placed.push(label);
    boxes.push(getLabelBox(label, fontSize));
    if (label.leader) {
      leaders.push(label.leader);
    }
  }
  return placed;
}
