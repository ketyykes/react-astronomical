import { cn } from "@react-astronomical/ui/lib/utils";

import type { EclipseType } from "../city-eclipses.server";

const RADIUS = 10;
// 地球本影在月球距離處的半徑約為月球的 2.6 倍
const UMBRA_RADIUS = RADIUS * 2.6;

/** 半徑 RADIUS 的圓被右側另一個圓遮住後，剩下部分的路徑；obscuration 為遮住的面積比例 */
function getLitPath(obscuration: number, coverRadius: number): string {
  // 兩圓越靠近，遮住的面積越大，因此以二分法找出圓心距
  let near = coverRadius - RADIUS;
  let far = coverRadius + RADIUS;
  let chord = 0;
  let halfChord = 0;
  for (let step = 0; step < 20; step++) {
    const distance = (near + far) / 2;
    chord = (distance ** 2 + RADIUS ** 2 - coverRadius ** 2) / (2 * distance);
    halfChord = Math.sqrt(RADIUS ** 2 - chord ** 2);
    const covered =
      RADIUS ** 2 * Math.acos(chord / RADIUS) +
      coverRadius ** 2 * Math.acos((distance - chord) / coverRadius) -
      distance * halfChord;
    if (covered / (Math.PI * RADIUS ** 2) > obscuration) {
      near = distance;
    } else {
      far = distance;
    }
  }

  const x = chord.toFixed(2);
  const y = halfChord.toFixed(2);
  const large = chord > 0 ? 1 : 0;
  return `M${x} -${y}A${RADIUS} ${RADIUS} 0 ${large} 0 ${x} ${y}A${coverRadius} ${coverRadius} 0 0 1 ${x} -${y}`;
}

/** 日月食的示意圖，缺角大小依實際的遮蔽比例；純裝飾，類型另以文字說明 */
export function EclipseGlyph({
  type,
  kind,
  obscuration = 0.5,
  className,
}: EclipseType & { obscuration?: number; className?: string }) {
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden className={cn("shrink-0 fill-none", className)}>
      {type === "solar" ? (
        <SolarShape kind={kind} obscuration={obscuration} />
      ) : (
        <LunarShape kind={kind} obscuration={obscuration} />
      )}
    </svg>
  );
}

function SolarShape({ kind, obscuration }: { kind: string; obscuration: number }) {
  if (kind === "partial") {
    return (
      <g transform="rotate(-45)">
        <circle r={RADIUS} strokeWidth="0.5" className="stroke-planet" />
        <path d={getLitPath(obscuration, RADIUS)} className="fill-planet" />
      </g>
    );
  }

  return (
    <>
      {kind === "total" ? (
        <circle r="6.4" strokeWidth="0.8" className="fill-foreground stroke-star dark:fill-sky" />
      ) : (
        <circle
          r={kind === "annular" ? 9 : 6.4}
          strokeWidth="2"
          className="fill-foreground stroke-planet dark:fill-sky"
        />
      )}
      {/* 日冕沿用星圖外圈的刻度畫法：一圈長度設為 360，每 30 度一條短線 */}
      {kind !== "annular" && (
        <circle
          r="9.75"
          strokeWidth="3"
          pathLength="360"
          strokeDasharray="5 25"
          className="stroke-star"
        />
      )}
    </>
  );
}

function LunarShape({ kind, obscuration }: { kind: string; obscuration: number }) {
  // 亮色主題的月亮色偏深，大面積時混入底色並描邊
  const lit = "fill-[color-mix(in_oklab,var(--moon)_40%,var(--background))] dark:fill-moon";
  // 地球本影內的月面呈暗紅色
  const umbra = "fill-[color-mix(in_oklch,var(--planet)_65%,black)]";
  if (kind === "total") {
    return <circle r={RADIUS} className={umbra} />;
  }
  if (kind === "partial") {
    return (
      <g transform="rotate(-45)">
        <circle r={RADIUS} className={umbra} />
        <path d={getLitPath(obscuration, UMBRA_RADIUS)} className={lit} />
        <circle r={RADIUS} strokeWidth="0.5" className="stroke-moon" />
      </g>
    );
  }

  return (
    <g transform="rotate(-45)">
      <circle r={RADIUS} strokeWidth="0.5" className="fill-moon/65 stroke-moon" />
      <path d={getLitPath(0.5, UMBRA_RADIUS)} className={lit} />
    </g>
  );
}
