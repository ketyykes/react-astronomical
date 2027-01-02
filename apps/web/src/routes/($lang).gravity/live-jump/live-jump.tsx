import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useElementSize } from "@/hooks/use-element-size";
import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";
import { getJump, WORLDS, type WorldId } from "@/lib/physics/gravity";

import { JumpControls } from "./jump-controls";
import { EARTH_X, HIGHEST_MARK, projectSpot, WORLD_X } from "./jump-scene";
import { useLiveJump } from "./use-live-jump";

// 尺離人多遠（公尺）
const RULER_X = WORLD_X + 0.62;
const MARKS = Array.from({ length: HIGHEST_MARK }, (_, index) => index + 1);

export interface LiveJumpProps {
  world: WorldId;
  onChange: (world: WorldId) => void;
  controlsRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態圖上、站在各星球上跳的景色；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveJump({ world, onChange, controlsRef }: LiveJumpProps) {
  const { t } = useTranslation("gravity");
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(stageRef);
  const live = useLiveJump(stageRef, world);
  const at = (x: number, up: number) => {
    const spot = projectSpot([x, 0, up], width, height);
    return { left: spot.x, top: spot.y };
  };

  function getPeak() {
    if (live.world === null || !live.hasJumped) return null;
    const { height: peak, time } = getJump(WORLDS.find(({ id }) => id === live.world)!.ratio);
    // 跳到最高點之後才標出來
    if (live.seconds !== null && live.seconds < time / 2) return null;
    const { left, top } = at(WORLD_X - 0.3, peak);
    const end = at(RULER_X, peak).left;
    return (
      <>
        <div
          style={{ left, top, width: end - left }}
          className="absolute border-t-2 border-planet"
        />
        {/* 放在刻度的數字右邊；右邊不夠時往左移，蓋住數字 */}
        <div style={{ top }} className="absolute inset-x-0 flex -translate-y-1/2">
          <span style={{ width: `calc(${end}px + 2.25rem)` }} />
          <span className="shrink-0 bg-background/80 px-1 text-sm font-bold tabular-nums sm:px-1.5 sm:text-base">
            {t("jump.height", { value: formatNumber(peak, locale, 2) })}
          </span>
        </div>
      </>
    );
  }

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive && (
        <>
          <div aria-hidden className="absolute inset-0 text-sm font-medium">
            <div
              style={{
                left: at(RULER_X, 0).left,
                top: at(RULER_X, HIGHEST_MARK).top,
                height: at(RULER_X, 0).top - at(RULER_X, HIGHEST_MARK).top,
              }}
              className="absolute border-l border-foreground/60"
            />
            {MARKS.map((mark) => (
              <div
                key={mark}
                style={at(RULER_X, mark)}
                className="absolute w-2 border-t border-foreground/60"
              >
                <span className="absolute left-full ml-1 -translate-y-1/2 bg-background/50 px-1 text-xs tabular-nums">
                  {mark}
                </span>
              </div>
            ))}
            {getPeak()}
            {(["earth", live.world ?? world] as const).map((id, index) => (
              <span
                key={index}
                style={at(index === 0 ? EARTH_X : WORLD_X, 0)}
                className="absolute mt-2 w-20 -translate-x-1/2 lg:w-28 text-center leading-tight text-balance"
              >
                <span className="bg-background/70 box-decoration-clone px-1">
                  {t("there.gravity", { world: t(`worlds.${id}`) })}
                </span>
              </span>
            ))}
          </div>
          {createPortal(
            <JumpControls
              world={world}
              isJumping={live.isJumping}
              onChange={onChange}
              onJump={live.jump}
            />,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );
}
