import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { Person } from "@/components/gravity-glyph";
import { getJumpHeight, type WorldId } from "@/lib/physics/gravity";

export interface Jumper {
  id: WorldId;
  ratio: number;
  height: number;
  time: number;
}

const SCALE_MARKS = [1, 2, 3, 4, 5];

/** 把公尺換成圖上的長度；每公尺的長度由 --meter 決定，窄螢幕較短 */
function toLength(meters: number): string {
  return `calc(var(--meter) * ${meters.toFixed(4)})`;
}

/**
 * 並排在同一條地面線上的人，人與高度刻度同一個比例。
 * seconds 是起跳後的秒數，null 時停在最高點。純裝飾，數字另外列在圖的下方
 */
export function JumpChart({ jumpers, seconds }: { jumpers: Jumper[]; seconds: number | null }) {
  const { t } = useTranslation("gravity");

  return (
    <div aria-hidden className="mt-6 [--meter:3.2rem] md:[--meter:4.25rem]">
      <div className="relative pl-5" style={{ height: toLength(6.3) }}>
        {SCALE_MARKS.map((mark) => (
          <div
            key={mark}
            className="absolute inset-x-0 border-t text-xs text-muted-foreground tabular-nums"
            style={{ bottom: toLength(mark) }}
          >
            <span className="absolute bottom-0.5 left-0 whitespace-nowrap">
              {mark}
              {mark === SCALE_MARKS.length && ` ${t("jump.scale")}`}
            </span>
          </div>
        ))}
        <div className="grid h-full grid-cols-10">
          {jumpers.map(({ id, ratio, height }) => {
            const current = seconds === null ? height : getJumpHeight(ratio, seconds);
            return (
              <div
                key={id}
                className={cn("relative", id === "earth" ? "text-primary" : "text-foreground")}
              >
                <div
                  className="absolute bottom-0 left-1/2 border-l border-constellation"
                  style={{ height: toLength(current) }}
                />
                <svg
                  data-testid={`jumper-${id}`}
                  viewBox="-30 -180 60 180"
                  className="absolute bottom-0 left-1/2"
                  style={{
                    width: toLength(0.6),
                    height: toLength(1.8),
                    transform: `translate(-50%, calc(${toLength(current)} * -1))`,
                  }}
                >
                  <Person isAirborne={current > 0} />
                </svg>
              </div>
            );
          })}
        </div>
        <div
          data-testid="ground"
          className="absolute inset-x-0 top-full border-t border-foreground"
        />
      </div>
      {/* 窄螢幕的欄位放不下名稱，分成上下兩排錯開 */}
      <div className="grid h-12 grid-cols-10 pl-5 text-xs md:hidden">
        {jumpers.map(({ id }) => (
          <div key={id} className="group relative">
            <div className="absolute top-0 left-1/2 h-1.5 border-l border-constellation group-even:h-6" />
            <p className="absolute top-2 left-1/2 -translate-x-1/2 whitespace-nowrap group-even:top-6.5">
              {t(`worlds.${id}`)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
