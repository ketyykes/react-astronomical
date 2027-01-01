import { memo } from "react";

import type { SimulationMoment } from "../simulation-moment";

// 日冕的流光：角度（度，由右方逆時針）、比底層多出的長度（太陽半徑）與寬度（度）；
// 赤道附近長、兩極短，是示意而非預測當天的形狀
const STREAMERS = [
  [5, 1.4, 10],
  [-20, 0.95, 9],
  [33, 0.7, 9],
  [57, 0.35, 7],
  [76, 0.16, 3],
  [88, 0.2, 3],
  [101, 0.15, 3],
  [124, 0.4, 7],
  [150, 0.9, 9],
  [177, 1.5, 9],
  [203, 0.8, 9],
  [228, 0.5, 8],
  [252, 0.16, 3],
  [264, 0.21, 3],
  [277, 0.15, 3],
  [299, 0.35, 6],
  [322, 0.7, 8],
];
// 即時的畫面出現後，由它畫太陽與月亮
export const LIVE_HIDDEN = "group-data-live/stage:opacity-0 print:opacity-100!";
const CORONA_BASE = 0.42;
// 由外到內疊上半透明的輪廓，越靠近日面越亮
const CORONA_LAYERS = 12;
const CORONA_STEP = 5;

/** 日冕在某個方向的延伸長度 */
function getCoronaExtent(angle: number): number {
  return STREAMERS.reduce((extent, [center, length, width]) => {
    const offset = ((angle - center + 540) % 360) - 180;
    return extent + length * Math.exp(-((offset / width) ** 2) / 2);
  }, CORONA_BASE);
}

function getCoronaPath(scale: number): string {
  const points = Array.from({ length: 360 / CORONA_STEP }, (_, index) => {
    const angle = index * CORONA_STEP;
    const radius = 1 + getCoronaExtent(angle) * scale;
    const radians = (angle * Math.PI) / 180;
    return `${(radius * Math.cos(radians)).toFixed(2)} ${(-radius * Math.sin(radians)).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}

const CORONA_PATHS = Array.from({ length: CORONA_LAYERS }, (_, index) =>
  getCoronaPath((1 - index / CORONA_LAYERS) ** 1.15),
);

/** 日冕，只有太陽完全被遮住時才看得到；angle 是太陽北極的方向，由上方順時針量（度） */
const Corona = memo(function Corona({ angle }: { angle: number }) {
  return (
    <g data-testid="corona" className="fill-star" transform={`rotate(${angle})`}>
      <filter id="corona-blur">
        <feGaussianBlur stdDeviation="0.075" />
      </filter>
      <g filter="url(#corona-blur)">
        {CORONA_PATHS.map((path, index) => (
          <path key={path} d={path} opacity={(0.025 + index ** 1.6 * 0.006).toFixed(3)} />
        ))}
      </g>
    </g>
  );
});

/** 日食的畫面：太陽固定在中央，月亮從旁邊經過 */
export function SolarScene({
  moment,
  coverRadius,
  sunTilt,
  moonColor,
}: {
  moment: SimulationMoment;
  coverRadius: number;
  sunTilt: number;
  moonColor: string;
}) {
  return (
    <g className={LIVE_HIDDEN}>
      {moment.coverage === 1 ? (
        <Corona angle={Math.round(moment.north + sunTilt)} />
      ) : (
        <circle r="1" className="fill-primary" />
      )}
      <circle
        data-testid="moon"
        cx={moment.x}
        cy={-moment.y}
        r={coverRadius}
        style={{ fill: moonColor }}
      />
    </g>
  );
}
