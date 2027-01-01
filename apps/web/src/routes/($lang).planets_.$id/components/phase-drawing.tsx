import { PLANET_DISCS } from "@/components/planet-glyph";
import { getMoonLitShape } from "@/lib/moon-shape";

import type { Figure } from "../planet-details.server";
import { STATIC_BODY } from "../static-body";

// 整個圓的寬度（角秒），容得下最大的時候：金星約 66、水星約 13
const FIELD_ARCSEC = { mercury: 16, venus: 72 };

export function getFieldArcsec(id: keyof typeof FIELD_ARCSEC): number {
  return FIELD_ARCSEC[id];
}

/** 圖上的半徑 */
export function getPhaseRadius(id: keyof typeof FIELD_ARCSEC, diameter: number): number {
  return (diameter / FIELD_ARCSEC[id]) * 100;
}

/** 水星與金星的盈虧，大小照比例，因此不同日期可以互相比較 */
export function PhaseDrawing({
  id,
  figure: { diameter, illumination, sunAngle },
}: {
  id: keyof typeof FIELD_ARCSEC;
  figure: Figure;
}) {
  const radius = getPhaseRadius(id, diameter);
  // 和月亮用同一種算法：0 度全暗、180 度全亮，亮面在右側
  const phaseAngle = (Math.acos(1 - 2 * illumination) * 180) / Math.PI;

  return (
    <g transform={`rotate(${sunAngle - 90}) scale(${radius})`} className={STATIC_BODY}>
      <circle
        r="1"
        className="fill-[color-mix(in_oklab,var(--foreground)_78%,var(--sky))] dark:fill-[color-mix(in_oklab,var(--moon)_12%,var(--sky))]"
      />
      <path {...getMoonLitShape(phaseAngle)} className={PLANET_DISCS[id].className} />
      <circle
        r="1"
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-[color-mix(in_oklab,var(--foreground)_50%,var(--sky))]"
      />
    </g>
  );
}
