import { cn } from "@react-astronomical/ui/lib/utils";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import type { OrbitPoint } from "@/lib/astronomy/mars";

// 圖的座標以 0.01 天文單位為單位，太陽在原點；火星最遠約 167
const AU = 100;
const MAP_RADIUS = 200;
const VIEW_RADIUS = 204;
const SUN_RADIUS = 9;
// 與距離刻度線相同，地球與火星的大小約為 2：1；太陽不依比例
const EARTH_RADIUS = 8;
const MARS_RADIUS = 5;
// 距離的文字離火星最遠多少
const MAX_DISTANCE_LABEL_OFFSET = 55;

interface Point {
  x: number;
  y: number;
}

// 各瀏覽器與伺服器的三角函數末位可能不同，取到小數一位才不會造成 hydration 不一致
function round(value: number): number {
  return Math.round(value * 10) / 10;
}

/** 從北方往下看，黃經逆時針增加 */
function getPoint({ longitude, distanceAu }: OrbitPoint): Point {
  const angle = (longitude * Math.PI) / 180;
  return {
    x: round(distanceAu * AU * Math.cos(angle)),
    y: round(-distanceAu * AU * Math.sin(angle)),
  };
}

function getPathData(points: OrbitPoint[]): string {
  return `M${points.map((point) => Object.values(getPoint(point)).join(" ")).join("L")}`;
}

function getDirection(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

export function OrbitMap({
  earth,
  mars,
  earthPath,
  marsPath,
  transferPath,
  distance,
  label,
}: {
  earth: OrbitPoint;
  mars: OrbitPoint;
  earthPath: OrbitPoint[];
  marsPath: OrbitPoint[];
  transferPath?: OrbitPoint[];
  distance: string;
  label: string;
}) {
  const earthPoint = getPoint(earth);
  const marsPoint = getPoint(mars);
  const arrivalPoint = transferPath && getPoint(transferPath[transferPath.length - 1]);
  const labels = { earth: earthPoint, mars: marsPoint, arrival: arrivalPoint, distance };

  return (
    <svg
      viewBox={`${-VIEW_RADIUS} ${-VIEW_RADIUS} ${2 * VIEW_RADIUS} ${2 * VIEW_RADIUS}`}
      role="img"
      aria-label={label}
      className="block w-full overflow-visible"
    >
      <circle r={MAP_RADIUS} className="fill-sky stroke-foreground" />
      <Orbit path={earthPath} />
      <Orbit path={marsPath} />
      {transferPath && (
        <path
          data-testid="transfer-orbit"
          d={getPathData(transferPath)}
          vectorEffect="non-scaling-stroke"
          strokeWidth="1.5"
          strokeDasharray="6 5"
          className="fill-none stroke-foreground"
        />
      )}
      <path
        d={`M${earthPoint.x} ${earthPoint.y}L${marsPoint.x} ${marsPoint.y}`}
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.5"
        className="stroke-planet"
      />
      {/* 字級以圖的座標為單位，寬度不同時各用一組，確保文字夠大 */}
      <MapLabels {...labels} fontSize={17} className="@min-[26rem]:hidden" />
      <MapLabels {...labels} fontSize={12.5} className="hidden @min-[26rem]:block" />
      {/* 天體畫在文字之上，才不會被文字外圍的底色蓋到 */}
      <circle r={SUN_RADIUS} className="fill-moon" />
      {arrivalPoint && (
        <circle
          cx={arrivalPoint.x}
          cy={arrivalPoint.y}
          r={MARS_RADIUS}
          vectorEffect="non-scaling-stroke"
          strokeWidth="1.5"
          className="fill-sky stroke-foreground"
        />
      )}
      <circle cx={earthPoint.x} cy={earthPoint.y} r={EARTH_RADIUS} className="fill-foreground" />
      <circle
        data-testid="mars"
        cx={marsPoint.x}
        cy={marsPoint.y}
        r={MARS_RADIUS}
        className="fill-planet"
      />
    </svg>
  );
}

// 播放時每個影格都會重畫，軌道不變就不必重算
const Orbit = memo(function Orbit({ path }: { path: OrbitPoint[] }) {
  return (
    <path
      d={`${getPathData(path)}Z`}
      vectorEffect="non-scaling-stroke"
      className="fill-none stroke-constellation"
    />
  );
});

function MapLabels({
  earth,
  mars,
  arrival,
  distance,
  fontSize,
  className,
}: {
  earth: Point;
  mars: Point;
  arrival?: Point;
  distance: string;
  fontSize: number;
  className: string;
}) {
  const { t } = useTranslation("mars");
  const toMars = getDirection(earth, mars);
  // 距離標在連線的一側，兩顆行星的名稱都往另一側的外端偏，任何日期都不會互相重疊
  const side = { x: -toMars.y, y: toMars.x };
  const marsSide = getDirection(side, { x: toMars.x * 1.5, y: toMars.y * 1.5 });
  const earthSide = getDirection(side, { x: -toMars.x * 1.5, y: -toMars.y * 1.5 });
  // 標在連線中點；連線很長時會經過太陽旁邊，改為靠近火星以免壓到太陽
  const lineOffset = Math.min(
    Math.hypot(mars.x - earth.x, mars.y - earth.y) / 2,
    MAX_DISTANCE_LABEL_OFFSET,
  );
  const linePoint = { x: mars.x - toMars.x * lineOffset, y: mars.y - toMars.y * lineOffset };

  return (
    // 文字外圍描一圈底色，壓在線上仍看得清楚
    <g
      fontSize={fontSize}
      strokeWidth={fontSize / 3}
      strokeLinejoin="round"
      textAnchor="middle"
      className={cn("fill-foreground stroke-sky [paint-order:stroke]", className)}
    >
      <MapLabel
        text={t("orbit.sun")}
        point={{ x: 0, y: 0 }}
        direction={{ x: 0, y: 1 }}
        gap={SUN_RADIUS + 2}
        fontSize={fontSize}
        className="fill-muted-foreground"
      />
      {arrival && (
        <MapLabel
          text={t("orbit.arrival")}
          point={arrival}
          direction={getDirection(arrival, { x: 0, y: 0 })}
          gap={MARS_RADIUS + 4}
          fontSize={fontSize}
        />
      )}
      <MapLabel
        text={t("scale.earth")}
        point={earth}
        direction={earthSide}
        gap={EARTH_RADIUS + 4}
        fontSize={fontSize}
        className="font-bold"
      />
      <MapLabel
        text={t("name")}
        point={mars}
        direction={marsSide}
        gap={MARS_RADIUS + 4}
        fontSize={fontSize}
        className="font-bold"
      />
      <MapLabel text={distance} point={linePoint} direction={side} gap={6} fontSize={fontSize} />
    </g>
  );
}

/** 將文字放在 point 的 direction 方向，邊緣與 point 相隔 gap；方向連續變化時位置也連續 */
function MapLabel({
  text,
  point,
  direction,
  gap,
  fontSize,
  className,
}: {
  text: string;
  point: Point;
  direction: Point;
  gap: number;
  fontSize: number;
  className?: string;
}) {
  // 估計文字寬度：漢字為全形，其餘約 0.6 個字寬
  const width = [...text].reduce((sum, char) => sum + (char > "\u2e80" ? 1 : 0.6), 0) * fontSize;
  const offset = gap + (Math.abs(direction.x) * width) / 2 + (Math.abs(direction.y) * fontSize) / 2;
  // 較長的文字靠近左右邊緣時往內推，避免超出畫面
  const maxX = VIEW_RADIUS + 8 - width / 2;
  const x = Math.min(Math.max(point.x + direction.x * offset, -maxX), maxX);

  return (
    <text x={round(x)} y={round(point.y + direction.y * offset)} dy="0.36em" className={className}>
      {text}
    </text>
  );
}
