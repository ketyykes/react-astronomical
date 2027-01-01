import { cn } from "@react-astronomical/ui/lib/utils";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import { formatNumber } from "@/lib/format-number";

import type { ConstellationDetails } from "../constellation-details.server";
import {
  getDepthView,
  getLabels,
  getStarRadius,
  HALF_HEIGHT,
  HALF_WIDTH,
  SIDE_VIEW,
} from "../depth/depth-scene";
import { formatDistance } from "../format-distance";
import { useLiveDepth } from "../use-live-depth";

// 字級以圖的座標為單位，圖愈窄用愈大的一組，實際大小都在 12 到 16 像素之間
const FONTS = [
  { fontSize: 13.4, className: "@min-[20rem]:hidden" },
  { fontSize: 11.4, className: "hidden @min-[20rem]:block @min-[26rem]:hidden" },
  { fontSize: 8.8, className: "hidden @min-[26rem]:block @min-[34rem]:hidden" },
  { fontSize: 6.7, className: "hidden @min-[34rem]:block" },
];
const SIDES = ["earth", "side"] as const;

/** 星座的立體樣子：從側面看，每顆星離地球多遠 */
export function ConstellationDepth({ details }: { details: ConstellationDetails }) {
  const { t } = useTranslation("constellations");
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const { depth } = details;
  const name = t(`names.${details.id}`);
  const formatLightYears = (lightYears: number) =>
    t("detail.stars.lightYears", { distance: formatDistance(lightYears, locale) });
  const texts = {
    earth: t("detail.depth.earth"),
    formatRing: (lightYears: number) =>
      t("detail.depth.ring", { distance: formatNumber(lightYears, locale) }),
  };
  const live = useLiveDepth(stageRef, { figure: depth, texts });
  const handlers = useTurnDrag(live.turn, (element) => 4 / element.clientWidth);

  const reliable = details.stars
    .flatMap(({ name: star, distanceLightYears: distance }) =>
      distance === null ? [] : [{ star, distance }],
    )
    .sort((a, b) => a.distance - b.distance);
  const near = reliable[0];
  const far = reliable.at(-1)!;
  const hasUnknown = reliable.length < details.stars.length;
  const notes = [
    t("detail.depth.note"),
    depth.stars.some(({ isBeyond }) => isBeyond) ? t("detail.depth.beyond") : "",
  ].filter(Boolean);

  return (
    <ContentSection
      title={t("detail.depth.title", { name })}
      note={notes.join(locale === "en" ? " " : "")}
    >
      <p className="leading-relaxed text-pretty">
        {t(hasUnknown ? "detail.depth.answerReliable" : "detail.depth.answer", {
          near: near.star,
          nearDistance: formatLightYears(near.distance),
          far: far.star,
          farDistance: formatLightYears(far.distance),
        })}
      </p>
      <figure className="@container mt-6">
        <div
          data-bleed
          data-live={live.isLive || undefined}
          className="dark group/depth relative bg-sky text-foreground scheme-dark print:scheme-light"
        >
          {renderStatic()}
          <div ref={stageRef} className="absolute inset-0 print:hidden" />
          {live.isLive && (
            <div
              {...handlers}
              data-md-skip
              role="application"
              aria-label={t("detail.depth.label", { name })}
              tabIndex={0}
              className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom outline-ring select-none focus-visible:outline-2 active:cursor-grabbing print:hidden"
            />
          )}
        </div>
        {/* 先留好位置，即時畫面出現時版面不動 */}
        <div
          data-md-skip
          className={cn(
            "mt-4 flex print:hidden",
            !live.isUnavailable && "not-effects:hidden",
            !live.isLive && "invisible",
          )}
        >
          {SIDES.map((side) => (
            <button
              key={side}
              type="button"
              aria-pressed={live.side === side}
              onClick={() => live.turnTo(side)}
              className="min-h-11 cursor-pointer border border-input px-4 py-2 outline-ring not-first:-ml-px hover:bg-secondary focus-visible:z-10 focus-visible:outline-2 aria-pressed:z-10 aria-pressed:border-foreground aria-pressed:font-bold"
            >
              {t(`detail.depth.views.${side}`)}
            </button>
          ))}
        </div>
      </figure>
    </ContentSection>
  );

  function renderStatic() {
    const view = getDepthView(depth, SIDE_VIEW);
    const earth = view.earth!;
    return (
      <svg
        viewBox={`${-HALF_WIDTH} ${-HALF_HEIGHT} ${HALF_WIDTH * 2} ${HALF_HEIGHT * 2}`}
        role="img"
        aria-label={t("detail.depth.figure", { name })}
        className="block w-full effects:transition-opacity effects:duration-700 group-data-live/depth:opacity-0 print:opacity-100!"
      >
        <g className="fill-none stroke-muted-foreground">
          {view.rings.map(({ lightYears, points }) => (
            <polyline
              key={lightYears}
              points={points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
              vectorEffect="non-scaling-stroke"
              className="opacity-50"
            />
          ))}
          <path
            d={view.stars
              .map(
                ({ x, y }) =>
                  `M${earth.x.toFixed(1)} ${earth.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`,
              )
              .join("")}
            vectorEffect="non-scaling-stroke"
            className="opacity-20"
          />
        </g>
        {depth.lines.map((line) => (
          <polyline
            key={line.join(" ")}
            points={line
              .map((index) => `${view.stars[index].x.toFixed(1)},${view.stars[index].y.toFixed(1)}`)
              .join(" ")}
            strokeWidth="1.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="fill-none stroke-constellation"
          />
        ))}
        {depth.stars.map(({ magnitude, isBeyond }, index) => (
          <circle
            // 順序固定
            key={index}
            cx={view.stars[index].x.toFixed(1)}
            cy={view.stars[index].y.toFixed(1)}
            r={getStarRadius(magnitude).toFixed(1)}
            vectorEffect="non-scaling-stroke"
            className={isBeyond ? "fill-sky stroke-star" : "fill-star"}
          />
        ))}
        <circle
          cx={earth.x.toFixed(1)}
          cy={earth.y.toFixed(1)}
          r="2.4"
          className="fill-[oklch(0.75_0.12_245)]"
        />
        {FONTS.map(({ fontSize, className }) => (
          <g key={fontSize} fontSize={fontSize} dominantBaseline="central" className={className}>
            {getLabels(depth, view, { fontSize, ...texts }).map(({ x, y, text, kind }) => (
              <text
                key={text}
                x={x.toFixed(1)}
                y={y.toFixed(1)}
                strokeWidth={fontSize / 4}
                paintOrder="stroke"
                className={cn(
                  "stroke-sky",
                  kind === "ring" ? "fill-muted-foreground" : "fill-foreground",
                )}
              >
                {text}
              </text>
            ))}
          </g>
        ))}
      </svg>
    );
  }
}
