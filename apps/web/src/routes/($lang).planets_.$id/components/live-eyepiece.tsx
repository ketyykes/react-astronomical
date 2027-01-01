import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useTurnDrag } from "@/hooks/use-turn-drag";

import type { Figure } from "../planet-details.server";
import { type LivePlanetId, useLivePlanet } from "../use-live-planet";

// 字級放大時文字折行
const BUTTON = "h-auto min-h-11 max-w-full rounded-sm py-2 text-base whitespace-normal";

/**
 * 目鏡裡的行星：children 是靜態的圖，特效開啟時由立體的行星取代。radius 是圖上的赤道半徑。
 * 望遠鏡裡的天空是黑的，因此所有主題都用深色，列印時除外
 */
export function LiveEyepiece({
  id,
  figure,
  radius,
  caption,
  children,
}: {
  id: LivePlanetId;
  figure: Figure;
  radius: number;
  // 圖說，操作的說明接在後面
  caption: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation(["planet-pages", "planets"]);
  const stageRef = useRef<HTMLDivElement>(null);
  const planet = useLivePlanet(stageRef, { id, figure, radius });
  // 拖曳的距離和行星表面移動的距離大致相同
  const handlers = useTurnDrag(planet.turn, (element) => 5 / element.clientWidth);
  const name = t(`planets:names.${id}`);

  return (
    <>
      <div className="relative">
        <div
          data-bleed
          data-live={planet.isLive || undefined}
          data-close={planet.isClose || undefined}
          className="dark group/planet relative text-foreground scheme-dark print:scheme-light"
        >
          {/* 圖的範圍比圓大一點 */}
          <div className="absolute inset-[calc(100%/102)] rounded-full bg-sky" />
          <div ref={stageRef} className="absolute inset-0 print:hidden" />
          <div className="relative">{children}</div>
          {/* 遠看木星時只有一個小點，也還有衛星，靠近才能轉 */}
          {planet.isLive && (id !== "jupiter" || planet.isClose) && (
            <div
              {...handlers}
              data-md-skip
              role="application"
              aria-label={t("figure.live.label", { planet: name })}
              tabIndex={0}
              className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom rounded-full outline-ring select-none focus-visible:outline-2 active:cursor-grabbing print:hidden"
            />
          )}
        </div>
        {/* 邊線跟著頁面的主題 */}
        <div className="pointer-events-none absolute inset-[calc(100%/102)] rounded-full border border-foreground" />
      </div>
      {/* 先留好位置，即時畫面出現時版面不動 */}
      <div
        data-md-skip
        className={cn(
          "mt-4 flex min-h-11 flex-wrap justify-center gap-2 print:hidden",
          !planet.isUnavailable && "not-effects:hidden",
          !planet.isLive && "invisible",
        )}
      >
        {id === "jupiter" && (
          <Button variant="outline" onClick={planet.toggleClose} className={BUTTON}>
            {t(planet.isClose ? "figure.live.moons" : "figure.live.close")}
          </Button>
        )}
        <Button
          variant="outline"
          // 用 aria-disabled，按下之後焦點才會留在原處
          aria-disabled={!planet.isTurned}
          onClick={() => planet.isTurned && planet.resetTurn()}
          className={cn(BUTTON, "aria-disabled:opacity-50")}
        >
          {t("figure.live.reset")}
        </Button>
      </div>
      {caption}
      <p
        data-md-skip
        className={cn(
          "mt-2 text-sm leading-relaxed text-pretty text-muted-foreground print:hidden",
          !planet.isUnavailable && "not-effects:hidden",
          !planet.isLive && "invisible",
        )}
      >
        {t(`figure.live.hints.${id}`)}
      </p>
    </>
  );
}
