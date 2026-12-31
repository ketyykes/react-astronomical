import { cn } from "@react-astronomical/ui/lib/utils";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";

import { hasEffects } from "@/hooks/use-effects";
import type { LandingMission } from "@/lib/landings/landing-page.server";
import type { GlobeBody } from "@/lib/landings/subsolar.server";
import {
  createGlobeRenderer,
  getGlobeRadius,
  type GlobeRenderer,
} from "@/lib/webgl/globe-renderer";
import { type GeoPoint, getTurn, project, turnView } from "@/lib/webgl/globe-view";

import { LandingMarker } from "./landing-marker";

// 方向鍵每次轉動的弧度
const KEY_STEP = (5 * Math.PI) / 180;
// 方向鍵對應的拖曳方向：往右看東邊、往上看北邊
const KEY_TURNS: Record<string, [number, number]> = {
  ArrowLeft: [KEY_STEP, 0],
  ArrowRight: [-KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};

// 移動超過這個距離（像素）才算拖曳；觸控還要判斷是橫向拖曳還是直向捲動，因此放寬
const MOUSE_THRESHOLD = 3;
const TOUCH_THRESHOLD = 8;

// 轉到選取地點的時間（毫秒），愈遠愈久
const TURN_MS = 600;
const EXTRA_TURN_MS = 300;

// 標記與名稱占用的大小（像素），用來避免互相覆蓋
const DOT_RADIUS = 8;
const LABEL_GAP = 6;
const LABEL_HALF_HEIGHT = 11;
// 名稱與其他標記至少隔這麼遠，才不會被當成那個標記的名稱
const CLEARANCE = 16;

interface Drag {
  x: number;
  y: number;
  isTurning: boolean;
}

interface Turn {
  from: GeoPoint;
  to: GeoPoint;
  duration: number;
  // 第一次繪製時才開始計時，在畫面外選取的任務捲動過來後仍看得到轉動
  startedAt: number | null;
}

interface Box {
  left: number;
  right: number;
  y: number;
  halfHeight: number;
}

function isOverlapping(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && Math.abs(a.y - b.y) < a.halfHeight + b.halfHeight;
}

function getEasing(progress: number): number {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2;
}

/**
 * 可以拖曳與用方向鍵轉動的球體，標記是疊在畫布上的連結；只在畫面需要改變時重繪。
 * 每一格只改標記的樣式，不經過 React，轉動才會順暢
 */
export function Globe({
  body,
  missions,
  selected,
  isAccent,
  sun,
  hintId,
  isLive,
  onLiveChange,
}: {
  body: GlobeBody;
  // 掛載期間不可改變
  missions: LandingMission[];
  selected: LandingMission;
  isAccent: (mission: LandingMission) => boolean;
  sun: GeoPoint;
  hintId: string;
  // null 表示還在載入
  isLive: boolean | null;
  onLiveChange: (isLive: boolean) => void;
}) {
  const { t } = useTranslation("landings");
  const { key } = useLocation();
  const stageRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef(new Map<string, HTMLLIElement>());
  const labelWidthsRef = useRef(new Map<string, number>());
  const rendererRef = useRef<GlobeRenderer | null>(null);
  const isVisibleRef = useRef(false);
  const centerRef = useRef<GeoPoint>(selected);
  const turnRef = useRef<Turn | null>(null);
  const requestRef = useRef(0);
  const dragRef = useRef<Drag | null>(null);
  const isDraggedRef = useRef(false);

  const handleLiveChange = useEffectEvent(onLiveChange);

  function requestDraw() {
    if (requestRef.current === 0) {
      requestRef.current = requestAnimationFrame(drawFrame);
    }
  }

  // 離開視窗時不繪製，回來時再補畫；分頁在背景時瀏覽器不會呼叫
  const drawFrame = useEffectEvent((now: number) => {
    requestRef.current = 0;
    if (!rendererRef.current || !isVisibleRef.current) {
      return;
    }
    const turn = turnRef.current;
    if (turn) {
      turn.startedAt ??= now;
      const progress = Math.min(1, (now - turn.startedAt) / turn.duration);
      centerRef.current = getTurn(turn.from, turn.to, getEasing(progress));
      if (progress === 1) {
        turnRef.current = null;
      } else {
        requestDraw();
      }
    }
    rendererRef.current.draw(centerRef.current);
    placeMarkers();
  });

  /** 標記跟著地形移動，背面的隱藏；名稱依序放在有空間的一側，選取的優先，其次是特別標出的任務 */
  function placeMarkers() {
    const { clientWidth, clientHeight } = stageRef.current!;
    const radius = getGlobeRadius(clientWidth, clientHeight);
    const visible = missions.flatMap((mission) => {
      const marker = markerRefs.current.get(mission.id)!;
      const { x, y, depth } = project(mission, centerRef.current);
      // 隱藏的連結無法聚焦；正面的沿用外層，外層隱藏時才會跟著隱藏
      marker.style.visibility = depth > 0 ? "" : "hidden";
      if (depth <= 0) {
        return [];
      }
      const left = clientWidth / 2 + x * radius;
      const top = clientHeight / 2 - y * radius;
      marker.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      const isSelected = mission.id === selected.id;
      return [
        {
          marker,
          isSelected,
          priority: (isSelected ? 2 : 0) + (isAccent(mission) ? 1 : 0),
          width: labelWidthsRef.current.get(mission.id) ?? 0,
          dot: {
            left: left - DOT_RADIUS,
            right: left + DOT_RADIUS,
            y: top,
            halfHeight: DOT_RADIUS,
          },
        },
      ];
    });

    const labels: Box[] = [];
    for (const { marker, isSelected, width, dot } of visible.sort(
      (a, b) => b.priority - a.priority,
    )) {
      const sides = [
        { side: "right", left: dot.right + LABEL_GAP, right: dot.right + LABEL_GAP + width },
        { side: "left", left: dot.left - LABEL_GAP - width, right: dot.left - LABEL_GAP },
      ].map(({ side, left, right }) => {
        const box: Box = { left, right, y: dot.y, halfHeight: LABEL_HALF_HEIGHT };
        const nearby = {
          ...box,
          left: side === "left" ? left - CLEARANCE : left,
          right: side === "right" ? right + CLEARANCE : right,
        };
        const isOutside = left < 0 || right > clientWidth;
        return {
          side,
          box,
          // 超出畫面比蓋住其他標記更糟
          cost:
            (isOutside ? 100 : 0) +
            labels.filter((other) => isOverlapping(box, other)).length +
            visible.filter((other) => isOverlapping(nearby, other.dot)).length,
        };
      });
      const { side, box, cost } = sides[1].cost < sides[0].cost ? sides[1] : sides[0];
      const isShown = isSelected || cost === 0;
      marker.dataset.side = side;
      marker.toggleAttribute("data-labeled", isShown);
      if (isShown) {
        labels.push(box);
      }
    }
  }

  const redraw = useEffectEvent(requestDraw);

  const measureLabels = useEffectEvent(() => {
    for (const [id, marker] of markerRefs.current) {
      labelWidthsRef.current.set(
        id,
        marker.querySelector<HTMLElement>("a > :last-child")!.offsetWidth,
      );
    }
    requestDraw();
  });

  // 用 useLayoutEffect：離開頁面時 ref 會立刻清空，useEffect 卻可能等到下一個影格之後才清理，
  // 其間執行的影格與監聽會取不到元素
  useLayoutEffect(() => {
    const stage = stageRef.current!;
    // 釋放過的環境無法在同一個 canvas 重建，因此每次掛載都建立新的
    const canvas = document.createElement("canvas");
    canvas.className =
      "absolute inset-0 size-full effects:animate-in effects:fade-in effects:duration-300";
    const controller = new AbortController();
    let isStarted = false;
    let isLost = false;

    async function start() {
      isLost = false;
      const renderer = createGlobeRenderer(canvas, sun);
      if (!renderer) {
        handleLiveChange(false);
        return;
      }
      try {
        const response = await fetch(`/globe/${body}.webp`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`貼圖回傳 ${response.status}`);
        }
        renderer.setSurface(await createImageBitmap(await response.blob()));
      } catch {
        renderer.destroy();
        if (!controller.signal.aborted) {
          handleLiveChange(false);
        }
        return;
      }
      if (controller.signal.aborted) {
        renderer.destroy();
        return;
      }
      // 下載期間失去環境，等恢復後重新開始
      if (isLost) {
        return;
      }
      rendererRef.current = renderer;
      stage.prepend(canvas);
      measureLabels();
      handleLiveChange(true);
    }

    // 顯示卡重設等情況會失去環境，先換回平面地圖，恢復後重新建立
    const handleLost = (event: Event) => {
      event.preventDefault();
      isLost = true;
      rendererRef.current = null;
      canvas.remove();
      handleLiveChange(false);
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", start);

    const resizeObserver = new ResizeObserver(() => measureLabels());
    resizeObserver.observe(stage);
    document.fonts.addEventListener("loadingdone", measureLabels);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisibleRef.current = entry.isIntersecting;
      // 進入畫面才下載貼圖
      if (entry.isIntersecting && !isStarted) {
        isStarted = true;
        void start();
      }
      redraw();
    });
    intersectionObserver.observe(stage);

    return () => {
      controller.abort();
      resizeObserver.disconnect();
      document.fonts.removeEventListener("loadingdone", measureLabels);
      intersectionObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", start);
      canvas.remove();
      rendererRef.current?.destroy();
      rendererRef.current = null;
      cancelAnimationFrame(requestRef.current);
      requestRef.current = 0;
    };
  }, [body, sun]);

  // 選取任務後轉過去；key 會在每次點選時改變，轉開後再點同一個任務也會轉回來
  const turnToSelected = useEffectEvent(() => {
    const from = centerRef.current;
    const { depth } = project(selected, from);
    const isStill = !hasEffects();
    if (isStill || !rendererRef.current) {
      turnRef.current = null;
      centerRef.current = selected;
    } else {
      const angle = Math.acos(Math.max(-1, Math.min(1, depth)));
      const duration = TURN_MS + (EXTRA_TURN_MS * angle) / Math.PI;
      turnRef.current = { from, to: selected, duration, startedAt: null };
    }
    requestDraw();
  });
  useEffect(() => turnToSelected(), [selected.id, key]);

  /** x 往右、y 往上，以球的半徑為 1 */
  function turn(x: number, y: number) {
    turnRef.current = null;
    centerRef.current = turnView(centerRef.current, x, y);
    requestDraw();
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    isDraggedRef.current = false;
    if (event.isPrimary && event.button === 0) {
      dragRef.current = { x: event.clientX, y: event.clientY, isTurning: false };
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = dragRef.current;
    if (!previous || !event.isPrimary) {
      return;
    }
    const x = event.clientX - previous.x;
    const y = event.clientY - previous.y;
    if (!previous.isTurning) {
      const isMouse = event.pointerType === "mouse";
      if (Math.hypot(x, y) < (isMouse ? MOUSE_THRESHOLD : TOUCH_THRESHOLD)) {
        return;
      }
      // 直向手勢是在捲動頁面，瀏覽器接手之前也不能轉動
      if (!isMouse && Math.abs(x) <= Math.abs(y)) {
        endDrag();
        return;
      }
      // 確認是拖曳之後才接手，單純點選標記時連結才收得到點擊
      event.currentTarget.setPointerCapture(event.pointerId);
      isDraggedRef.current = true;
    }
    dragRef.current = { x: event.clientX, y: event.clientY, isTurning: true };
    // 確認是拖曳之前的移動不算，畫面才不會跳一下
    if (previous.isTurning) {
      const { clientWidth, clientHeight } = event.currentTarget;
      const radius = getGlobeRadius(clientWidth, clientHeight);
      turn(x / radius, -y / radius);
    }
  }

  function endDrag() {
    dragRef.current = null;
  }

  function handleClick(event: MouseEvent) {
    // 從標記開始的拖曳，放開時不算點選；以鍵盤點選時 detail 為 0
    if (isDraggedRef.current && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const direction = KEY_TURNS[event.key];
    if (direction && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      // 標記轉到背面後會隱藏並失去焦點，先把焦點交給球體，才能繼續按方向鍵
      event.currentTarget.focus({ preventScroll: true });
      turn(...direction);
    }
  }

  return (
    <div
      ref={stageRef}
      data-md-skip
      role="application"
      aria-label={t("globe.label", { body: t(`bodies.${body}`) })}
      aria-describedby={hintId}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={handleClick}
      onKeyDown={handleKeyDown}
      // 直向滑動仍用來捲動頁面、雙指仍可縮放，橫向拖曳才轉動
      className={cn(
        "absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom outline-ring select-none focus-visible:outline-2 active:cursor-grabbing",
        isLive !== true && "invisible",
      )}
    >
      <ul aria-label={t("globe.markers")} className="absolute inset-0">
        {missions.map((mission) => (
          <LandingMarker
            key={mission.id}
            ref={(marker) => {
              markerRefs.current.set(mission.id, marker!);
              return () => {
                markerRefs.current.delete(mission.id);
              };
            }}
            id={mission.id}
            name={mission.name}
            isAccent={isAccent(mission)}
            isSelected={mission.id === selected.id}
            side="right"
          />
        ))}
      </ul>
    </div>
  );
}
