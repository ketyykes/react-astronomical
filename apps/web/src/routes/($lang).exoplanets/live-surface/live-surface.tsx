import { cn } from "@react-astronomical/ui/lib/utils";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { useElementSize } from "@/hooks/use-element-size";
import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";
import { SUN_RADIUS } from "@/lib/live-surface/view";

import { getFocal, getStarLook, projectLook } from "./surface-scene";
import { useLiveSurface } from "./use-live-surface";

const DEGREE = Math.PI / 180;
// 恆星的半徑超過這個長度（CSS 像素）時，太陽的圓圈與名稱放得進恆星裡
const MIN_INSIDE_RADIUS = 70;
// 圓圈畫在旁邊時，和恆星相隔多遠（CSS 像素）
const GAP = 64;

/** 站在行星上看到的景色，蓋在靜態的大小比較上。程式較大，頁面載入完才下載 */
export default function LiveSurface({ planet }: { planet: Exoplanet }) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(stageRef);
  const { isLive, look, settled, turnBy } = useLiveSurface(stageRef, planet);
  const handlers = useTurnDrag(turnBy);
  const missing = [
    planet.starSize === null && t("standing.noStar"),
    planet.radius === null && t("standing.noSize"),
  ]
    .filter(Boolean)
    .join(locale === "en" ? " " : "");

  return (
    <>
      <div ref={stageRef} className="absolute inset-0 print:hidden" />
      {isLive && (
        <>
          {getSunRing()}
          <div
            {...handlers}
            role="application"
            aria-label={t("standing.view")}
            tabIndex={0}
            className="absolute inset-x-0.5 inset-y-[12%] cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing print:hidden"
          />
          {missing && (
            <p className="pointer-events-none absolute inset-x-4 bottom-[14%] text-center text-sm font-medium text-pretty print:hidden">
              <span className="bg-background/70 box-decoration-clone px-1.5 py-0.5">{missing}</span>
            </p>
          )}
        </>
      )}
    </>
  );

  /** 從地球看到的太陽有多大；和恆星照相同的比例。換行星時先淡出，等景色變完才出現 */
  function getSunRing() {
    if (!settled || settled.starSize === null) return null;
    const { starSize } = settled;
    const spot = projectLook(getStarLook(starSize, width / height > 1.4), look, width, height);
    if (!spot) return null;
    const focal = getFocal(height);
    const radius = focal * Math.tan(SUN_RADIUS * DEGREE);
    const starRadius = focal * Math.tan(SUN_RADIUS * starSize * DEGREE);
    const isInside = starRadius >= MIN_INSIDE_RADIUS;
    const left = isInside ? spot.x : spot.x - starRadius - GAP;
    return (
      <div
        style={{ left, top: spot.y }}
        className={cn(
          "absolute transition-opacity duration-300 print:hidden",
          isInside
            ? "text-background [&_span]:bg-foreground/80"
            : "text-foreground [&_span]:bg-background/70",
          settled.id !== planet.id && "opacity-0",
        )}
      >
        <div
          style={{ width: radius * 2, height: radius * 2 }}
          className="absolute -translate-1/2 rounded-full border-[1.5px] border-current"
        />
        <span
          style={{ top: radius + 4 }}
          className="absolute -translate-x-1/2 px-1.5 text-sm font-medium whitespace-nowrap"
        >
          {t("standing.sun")}
        </span>
      </div>
    );
  }
}
