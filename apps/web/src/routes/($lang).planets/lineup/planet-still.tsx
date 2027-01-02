import { useId } from "react";

import { PLANET_DISCS } from "@/components/planet-glyph";
import type { PlanetId } from "@/lib/astronomy/planets.server";
import { getMoonLitShape } from "@/lib/moon-shape";

import { getIllumination, type PlanetLook, STILL_SIZE } from "./planet-looks";

// 環的內緣與外緣，以赤道半徑為單位：https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html
const RING = { inner: 1.239, outer: 2.27 };

const round = (value: number) => Math.round(value * 100) / 100;

/** 一顆行星的靜態圖，單位是角秒：大小、盈虧與土星環的傾斜都和即時畫面相同 */
export function PlanetStill({ id, look }: { id: PlanetId; look: PlanetLook }) {
  const shadeId = useId();
  const radius = round(look.diameter / 2);
  // 和月亮用同一種算法：0 度全暗、180 度全亮，亮面在右側
  const phaseAngle = Math.round((Math.acos(1 - 2 * getIllumination(look)) * 180) / Math.PI);
  const sunAngle = Math.round((Math.atan2(look.sun[0], look.sun[1]) * 180) / Math.PI);
  // 環很薄，接近側面時仍留一條看得見的細線
  const squash = Math.max(0.03, round(Math.abs(Math.sin((look.axisTilt * Math.PI) / 180))));
  // 北極朝我們時，環靠近我們的半圈在下面
  const isSouthern = look.axisTilt < 0;

  /** 環的半圈；前半圈蓋在本體上 */
  function getRing(isFront: boolean) {
    const [forth, back] = isFront === isSouthern ? [1, 0] : [0, 1];
    const [outer, inner] = [round(RING.outer * radius), round(RING.inner * radius)];
    return (
      <path
        d={`M${-outer} 0A${outer} ${round(outer * squash)} 0 0 ${forth} ${outer} 0H${inner}A${inner} ${round(inner * squash)} 0 0 ${back} ${-inner} 0Z`}
        transform={`rotate(${Math.round(look.axisAngle)})`}
        className="fill-[oklch(0.62_0.08_75)]/80"
      />
    );
  }

  return (
    <svg
      viewBox={[-STILL_SIZE / 2, -STILL_SIZE / 2, STILL_SIZE, STILL_SIZE].join(" ")}
      aria-hidden
      className="size-full"
    >
      <radialGradient id={shadeId}>
        <stop offset="0.5" stopOpacity="0" />
        <stop offset="1" stopOpacity="0.55" />
      </radialGradient>
      {id === "saturn" && getRing(false)}
      <g transform={`rotate(${sunAngle - 90}) scale(${radius})`}>
        {/* 背光的一面：金星與水星最近時幾乎全暗，也要看得到圓盤 */}
        <circle
          r="1"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          className="fill-foreground/10 stroke-foreground/40"
        />
        <path {...getMoonLitShape(phaseAngle)} className={PLANET_DISCS[id].className} />
        <path {...getMoonLitShape(phaseAngle)} fill={`url(#${shadeId})`} />
      </g>
      {id === "jupiter" && (
        // 南北兩條最明顯的雲帶
        <path
          d={`M${-round(radius * 0.94)} ${-round(radius * 0.26)}H${round(radius * 0.94)}M${-round(radius * 0.94)} ${round(radius * 0.26)}H${round(radius * 0.94)}`}
          transform={`rotate(${Math.round(look.axisAngle)})`}
          strokeWidth={round(radius * 0.18)}
          className="stroke-[oklch(0.5_0.09_45)]/60"
        />
      )}
      {id === "saturn" && getRing(true)}
    </svg>
  );
}
