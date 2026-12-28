import { useId } from "react";
import { useTranslation } from "react-i18next";

import {
  MERCURY_ORBIT_KM,
  NEPTUNE_ORBIT_KM,
  type SizeReferenceId,
  SUN_RADIUS_KM,
} from "../size-reference";

const VIEW_RADIUS = 100;
// 最大的圖形與邊緣保留一點距離
const MARGIN = 1.12;

// 台灣本島的外框，單位為公里，原點在島的中央；取自 Natural Earth 1:10m（公共領域），簡化到誤差 2 公里內
const TAIWAN_PATH =
  "M97-150l-8 10-2 9 1 15 7 5-4 1 0 12-6 5-1 14-11 13-6 13 2 7-23 97-10 20-12 13-1 7-15 14-8 14-7 20 0 33-5 7 1 10-8-7-5 3-3-10 1-10-7-20-12-14-13-7-10-11 5 4-9-11 0-7-10-30 2-6-5 3-1-5-5 1 4-6-4-2 3 0-3-4 6-19 3 0-2-2 4-3-3-9 2-5-3 0 0-3 6-27 23-37 30-57 7-7 5 0 11-24 13-18 33-12 6 2-5-5 5-7 6-4 8 0 13 14 20 5 2 10 9 2z";
const TAIWAN_HALF_LENGTH = 192;

function getRange(horizonKm: number, reference: SizeReferenceId): number {
  if (reference === "taiwan") {
    return Math.max(horizonKm, TAIWAN_HALF_LENGTH);
  }
  return reference === "sun" ? MERCURY_ORBIT_KM : horizonKm;
}

/** 依真實比例畫出視界，以及大小接近的台灣、太陽與水星軌道，或海王星軌道 */
export function SizeComparison({
  horizonKm,
  reference,
}: {
  horizonKm: number;
  reference: SizeReferenceId;
}) {
  const { t } = useTranslation("black-hole");
  const captionId = useId();
  const scale = VIEW_RADIUS / (getRange(horizonKm, reference) * MARGIN);
  // 較小的疊在上面，兩者才都看得到
  const isTaiwanOnTop = horizonKm > TAIWAN_HALF_LENGTH / 2;
  const taiwan = reference === "taiwan" && (
    <path
      d={TAIWAN_PATH}
      transform={`scale(${scale})`}
      vectorEffect="non-scaling-stroke"
      className="fill-constellation"
    />
  );

  return (
    <figure>
      {/* 視界固定是黑色，因此整張圖使用深色主題 */}
      <svg
        viewBox={`${-VIEW_RADIUS} ${-VIEW_RADIUS} ${2 * VIEW_RADIUS} ${2 * VIEW_RADIUS}`}
        role="img"
        aria-labelledby={captionId}
        className="dark mx-auto block w-full max-w-72 fill-none stroke-foreground"
      >
        {/* 背景用方形，才不會被當成視界 */}
        <rect
          x={-VIEW_RADIUS}
          y={-VIEW_RADIUS}
          width={2 * VIEW_RADIUS}
          height={2 * VIEW_RADIUS}
          className="fill-sky stroke-none"
        />
        {!isTaiwanOnTop && taiwan}
        <circle r={horizonKm * scale} vectorEffect="non-scaling-stroke" className="fill-black" />
        {isTaiwanOnTop && taiwan}
        {reference === "sun" && (
          <>
            <circle
              r={MERCURY_ORBIT_KM * scale}
              strokeDasharray="4 3"
              vectorEffect="non-scaling-stroke"
            />
            <circle r={SUN_RADIUS_KM * scale} className="fill-primary stroke-none" />
          </>
        )}
        {reference === "neptune" && (
          <circle
            r={NEPTUNE_ORBIT_KM * scale}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <figcaption
        id={captionId}
        data-md-skip
        className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground"
      >
        {t(`fall.figure.${reference}`)}
      </figcaption>
    </figure>
  );
}
