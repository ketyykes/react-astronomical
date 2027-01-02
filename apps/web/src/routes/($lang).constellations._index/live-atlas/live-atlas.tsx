import { type MouseEvent, type PointerEvent, type RefObject, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useElementSize } from "@/hooks/use-element-size";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { City } from "@/lib/cities";

import type { ConstellationList } from "../constellation-list.server";
import { AtlasControls, getIds } from "./atlas-controls";
import { type Figure, FIGURES } from "./atlas-figures";
import { getDirectionAt, getFocal, placeOnScreen } from "./atlas-scene";
import { useLiveAtlas } from "./use-live-atlas";

export interface LiveAtlasProps {
  controlsRef: RefObject<HTMLElement | null>;
  list: ConstellationList;
  city: City;
  isTonight: boolean;
}

// 按下到放開移動不到這麼多像素才算是點選
const CLICK_SLOP = 6;
// 點在連線旁邊這麼多像素內，就是選那個星座
const CLICK_REACH = 16;

/** 蓋在靜態圖上、可以轉動的星座；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveAtlas({ controlsRef, list, city, isTonight }: LiveAtlasProps) {
  const { t } = useTranslation("constellations");
  const stageRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef({ x: 0, y: 0 });
  const { width, height } = useElementSize(stageRef);
  const order = useMemo(() => getIds(list), [list]);
  const live = useLiveAtlas(
    stageRef,
    order,
    list.highlights.map(({ id }) => id),
  );
  const { view, current } = live;
  const aspect = width / height;
  // 畫面中央一個像素是多少弧度
  const getScale = () => 2 / (getFocal(view.field, aspect) * height);
  const handlers = useTurnDrag(live.turnBy, getScale);

  /** 控制項在畫面下方，舞台完全捲出去時先捲回來 */
  function showStage() {
    if (stageRef.current!.getBoundingClientRect().bottom > 0) return;
    stageRef.current!.scrollIntoView({ block: "nearest" });
  }

  function handleClick({ clientX, clientY }: MouseEvent) {
    const { x, y } = pressRef.current;
    if (Math.hypot(clientX - x, clientY - y) > CLICK_SLOP) return;
    const box = stageRef.current!.getBoundingClientRect();
    const across = ((clientX - box.left) / box.width) * 2 - 1;
    const up = 1 - ((clientY - box.top) / box.height) * 2;
    const direction = getDirectionAt(across, up, view, aspect);
    live.pickAt(direction, (CLICK_REACH * getScale() * 180) / Math.PI);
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
          <div aria-hidden>{getLabels()}</div>
          <div
            {...handlers}
            onPointerDown={(event: PointerEvent<HTMLElement>) => {
              pressRef.current = { x: event.clientX, y: event.clientY };
              handlers.onPointerDown(event);
            }}
            onClick={handleClick}
            role="application"
            aria-label={t("atlas.label")}
            tabIndex={0}
            className="absolute inset-x-0.5 inset-y-[10%] cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <AtlasControls
              list={list}
              city={city}
              isTonight={isTonight}
              current={current}
              isPlaying={live.isPlaying}
              onPlay={() => {
                showStage();
                live.togglePlay();
              }}
              onStep={(step) => {
                showStage();
                live.step(step);
              }}
              onPick={(id) => {
                showStage();
                live.pick(id);
              }}
            />,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );

  /** 圖的下方，不超出畫面 */
  function getLowest(segments: Figure["segments"]): number {
    const heights = segments.flat().map((end) => placeOnScreen(end, view, aspect)?.y ?? 0);
    return Math.max(Math.min(...heights) - 0.1, -0.78);
  }

  /** 星座的名稱：目前的放在圖的下方、排第一，其餘放在各自的中心；疊到前面的就不寫 */
  function getLabels() {
    const placed: { x: number; y: number; width: number }[] = [];
    const sorted = [...FIGURES].sort(
      (a, b) => Number(b.id === current) - Number(a.id === current) || b.radius - a.radius,
    );
    return sorted.map(({ id, center, segments }) => {
      const isCurrent = id === current;
      const spot = placeOnScreen(center, view, aspect);
      if (!spot || Math.abs(spot.y) > 0.82) return null;
      const name = t(`names.${id}`);
      // 中文一個字約 14 像素，英文約 8 像素
      const nameWidth = [...name].reduce((sum, letter) => sum + (letter > "~" ? 14 : 8), 16);
      const x = (0.5 + spot.x / 2) * width;
      const y = (0.5 - (isCurrent ? getLowest(segments) : spot.y) / 2) * height;
      if (x < nameWidth / 2 || x > width - nameWidth / 2) return null;
      const isCovered = placed.some(
        (other) =>
          Math.abs(other.x - x) < (other.width + nameWidth) / 2 && Math.abs(other.y - y) < 28,
      );
      if (isCovered) return null;
      placed.push({ x, y, width: nameWidth });
      return (
        <span
          key={id}
          style={{ left: x, top: y }}
          className={
            isCurrent
              ? "absolute -translate-1/2 bg-background/70 px-1.5 text-base font-bold whitespace-nowrap"
              : "absolute -translate-1/2 px-1.5 text-sm whitespace-nowrap text-muted-foreground"
          }
        >
          {name}
        </span>
      );
    });
  }
}
