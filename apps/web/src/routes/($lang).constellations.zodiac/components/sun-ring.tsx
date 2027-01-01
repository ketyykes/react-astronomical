import {
  ZodiacAquarius,
  ZodiacAries,
  ZodiacCancer,
  ZodiacCapricorn,
  ZodiacGemini,
  ZodiacLeo,
  ZodiacLibra,
  ZodiacPisces,
  ZodiacSagittarius,
  ZodiacScorpio,
  ZodiacTaurus,
  ZodiacVirgo,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { ECLIPTIC_CONSTELLATIONS } from "@/lib/astronomy/ecliptic-constellations";

import { type EclipticId, type SignId, SIGNS } from "../signs";

const SIGN_ICONS = {
  ari: ZodiacAries,
  tau: ZodiacTaurus,
  gem: ZodiacGemini,
  cnc: ZodiacCancer,
  leo: ZodiacLeo,
  vir: ZodiacVirgo,
  lib: ZodiacLibra,
  sco: ZodiacScorpio,
  sgr: ZodiacSagittarius,
  cap: ZodiacCapricorn,
  aqr: ZodiacAquarius,
  psc: ZodiacPisces,
};

// 圖的座標：地球在原點，由內到外是太陽、占星的 12 格與天文學的 13 格
const VIEW_RADIUS = 184;
const SUN_DISTANCE = 30;
const SIGN_RING = [46, 78];
const SIGN_ICON_RADIUS = 62;
const SIGN_ICON_SIZE = 18;
const CONSTELLATION_RING = [78, 182];
const NAME_RADIUS = 179;

interface Segment<Id> {
  id: Id;
  start: number;
  end: number;
}

const CONSTELLATIONS: Segment<EclipticId>[] = ECLIPTIC_CONSTELLATIONS.map(
  ({ id, start }, index) => ({
    id,
    start,
    // 雙魚座跨過 0 度
    end: ECLIPTIC_CONSTELLATIONS[index + 1]?.start ?? ECLIPTIC_CONSTELLATIONS[0].start + 360,
  }),
);

/** 從北方往下看，黃經逆時針增加；取到小數兩位，各瀏覽器與伺服器的結果才會相同 */
function toPoint(longitude: number, radius: number): string {
  const angle = (longitude * Math.PI) / 180;
  return `${(Math.cos(angle) * radius).toFixed(2)} ${(-Math.sin(angle) * radius).toFixed(2)}`;
}

function getSegmentPath({ start, end }: Segment<string>, [inner, outer]: number[]): string {
  return `M${toPoint(start, inner)}L${toPoint(start, outer)}A${outer} ${outer} 0 0 0 ${toPoint(end, outer)}L${toPoint(end, inner)}A${inner} ${inner} 0 0 1 ${toPoint(start, inner)}Z`;
}

/** 從地球看出去的方向：太陽對著天文學的哪個星座，以及占星說的是哪一個 */
export function SunRing({
  sun: { longitude, shift },
  constellation,
  sign,
}: {
  sun: { longitude: number; shift: number };
  constellation: EclipticId;
  sign: SignId;
}) {
  const { t } = useTranslation(["zodiac", "sky"]);
  const signs = SIGNS.map((id, index) => ({
    id,
    start: index * 30 - shift,
    end: (index + 1) * 30 - shift,
  }));

  return (
    <figure>
      <svg
        viewBox={`${-VIEW_RADIUS} ${-VIEW_RADIUS} ${2 * VIEW_RADIUS} ${2 * VIEW_RADIUS}`}
        role="img"
        aria-label={t("ring.label", {
          name: t(`sky:constellations.${constellation}`),
          sign: t(`signs.${sign}`),
        })}
        className="mx-auto block w-full max-w-136"
      >
        <g className="stroke-border">
          {signs.map((segment) => (
            <path
              key={segment.id}
              d={getSegmentPath(segment, SIGN_RING)}
              vectorEffect="non-scaling-stroke"
              className={segment.id === sign ? "fill-foreground" : "fill-background"}
            />
          ))}
          {CONSTELLATIONS.map((segment) => (
            <path
              key={segment.id}
              d={getSegmentPath(segment, CONSTELLATION_RING)}
              vectorEffect="non-scaling-stroke"
              className={segment.id === constellation ? "fill-foreground" : "fill-sky"}
            />
          ))}
        </g>
        {signs.map(({ id, start }) => {
          const Icon = SIGN_ICONS[id];
          const [x, y] = toPoint(start + 15, SIGN_ICON_RADIUS)
            .split(" ")
            .map(Number);
          return (
            <Icon
              key={id}
              x={x - SIGN_ICON_SIZE / 2}
              y={y - SIGN_ICON_SIZE / 2}
              size={SIGN_ICON_SIZE}
              className={id === sign ? "text-background" : "text-muted-foreground"}
            />
          );
        })}
        {CONSTELLATIONS.map(({ id, start, end }) => {
          const middle = (start + end) / 2;
          // 名稱沿著半徑排，左半邊轉 180 度才不會上下顛倒
          const isLeft = Math.cos((middle * Math.PI) / 180) < 0;
          return (
            <text
              key={id}
              transform={`rotate(${(isLeft ? 180 - middle : -middle).toFixed(2)})`}
              x={isLeft ? -NAME_RADIUS : NAME_RADIUS}
              dy="0.36em"
              textAnchor={isLeft ? "start" : "end"}
              className={
                id === constellation
                  ? "fill-background text-[15px] font-bold sm:text-[12px]"
                  : "fill-foreground text-[15px] sm:text-[12px]"
              }
            >
              {t(`sky:constellations.${id}`)}
            </text>
          );
        })}
        {/* 從地球看太陽的視線，指到反白的那兩格 */}
        <path
          d={`M0 0L${toPoint(longitude, SIGN_RING[0])}`}
          vectorEffect="non-scaling-stroke"
          className="stroke-moon stroke-2"
        />
        <circle
          r="8"
          cx={toPoint(longitude, SUN_DISTANCE).split(" ")[0]}
          cy={toPoint(longitude, SUN_DISTANCE).split(" ")[1]}
          className="fill-moon"
        />
        <circle r="4" className="fill-foreground" />
      </svg>
      <figcaption className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("ring.caption")}
      </figcaption>
    </figure>
  );
}
