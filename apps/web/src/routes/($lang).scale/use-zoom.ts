import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router";

import { hasEffects } from "@/hooks/use-effects";
import { useSearchWriter } from "@/hooks/use-search-writer";
import {
  clampZoom,
  DEFAULT_INDEX,
  getNearestIndex,
  getStation,
  SCALE_OBJECTS,
} from "@/lib/physics/cosmic-scale";

import { type Motion, stepSpring } from "./zoom-spring";

// 彈簧的快慢（1／秒）：跳到某一站時看得清楚過程，用手操作時緊跟著手
const STATION_STIFFNESS = 6.5;
const HAND_STIFFNESS = 22;
const COAST_STIFFNESS = 7;
// 每多一個數量級，過程就慢一點，一次跨越整個宇宙約 5 秒
const DISTANCE_SLOWDOWN = 0.12;
// 放開雙指後，依最後的速度再滑行這麼多秒
const COAST_SECONDS = 0.18;
// 離目標這麼近就當作停下來
const REST_DISTANCE = 0.002;
const ARRIVE_DISTANCE = 0.03;
// 最後一次操作後，隔這麼久才更新文字與網址
const COMMIT_DELAY = 250;
// 分頁切到背景再回來時，避免一次跳過一大段（秒）
const MAX_ELAPSED = 0.1;

export function parseObjectIndex(value: string | null): number {
  const index = SCALE_OBJECTS.findIndex(({ id }) => id === value);
  return index === -1 ? DEFAULT_INDEX : index;
}

/**
 * 縮放的狀態。過程中只以 onDraw 直接更新畫面，不重新渲染；停下來後 index 才改變，並寫回網址的 at。
 * 縮放值是畫面寬度代表幾公尺，取以 10 為底的對數；thumb 是滑桿的位置，用手操作時領先畫面；target 是即將停下來的縮放值
 */
export function useZoom(onDraw: (zoom: number, thumb: number, target: number) => void) {
  const [searchParams] = useSearchParams();
  const urlIndex = parseObjectIndex(searchParams.get("at"));
  // 停留的物體；null 表示以網址為準
  const [settledIndex, setSettledIndex] = useState<number | null>(null);
  const index = settledIndex ?? urlIndex;

  const [initialZoom] = useState(() => getStation(urlIndex));
  const motionRef = useRef<Motion>({ position: initialZoom, velocity: 0 });
  const targetRef = useRef(initialZoom);
  const stiffnessRef = useRef(STATION_STIFFNESS);
  const lastInputRef = useRef(0);
  const requestRef = useRef(0);
  const previousRef = useRef(0);
  const onDrawRef = useRef(onDraw);

  let nextSearch: string | null = null;
  if (index !== urlIndex) {
    const next = new URLSearchParams(searchParams);
    next.set("at", SCALE_OBJECTS[index].id);
    nextSearch = next.toString();
  }
  useSearchWriter(nextSearch, () => setSettledIndex(null));

  function draw() {
    const { position } = motionRef.current;
    const target = targetRef.current;
    const thumb = stiffnessRef.current === HAND_STIFFNESS ? target : position;
    onDrawRef.current(position, thumb, target);
  }

  /** 移到指定的縮放值；特效關閉時直接到位 */
  function moveTo(zoom: number, stiffness: number) {
    targetRef.current = clampZoom(zoom);
    stiffnessRef.current = stiffness;
    if (!hasEffects()) {
      motionRef.current = { position: targetRef.current, velocity: 0 };
      draw();
    }
    if (requestRef.current === 0) {
      previousRef.current = Number(document.timeline.currentTime);
      requestRef.current = requestAnimationFrame(tick);
    }
  }

  // 開始與結束都不經過 React 的狀態，縮放期間完全不重新渲染
  function tick() {
    const now = Number(document.timeline.currentTime);
    const target = targetRef.current;
    const elapsed = Math.min((now - previousRef.current) / 1000, MAX_ELAPSED);
    previousRef.current = now;
    motionRef.current = stepSpring(motionRef.current, target, stiffnessRef.current, elapsed);
    const distance = Math.abs(motionRef.current.position - target);
    const isIdle = performance.now() - lastInputRef.current >= COMMIT_DELAY;
    const isResting =
      distance < REST_DISTANCE && Math.abs(motionRef.current.velocity) < REST_DISTANCE;
    if (isResting) {
      motionRef.current = { position: target, velocity: 0 };
    }
    draw();
    if (isIdle && distance < ARRIVE_DISTANCE) {
      setSettledIndex(getNearestIndex(target));
    }
    requestRef.current = isIdle && isResting ? 0 : requestAnimationFrame(tick);
  }

  useEffect(() => {
    onDrawRef.current = onDraw;
  });
  // 元素移除之前就要停下來，否則可能還會再畫一格
  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = 0;
    },
    [],
  );

  /** 移到某一站 */
  function goTo(nextIndex: number) {
    const station = getStation(Math.min(SCALE_OBJECTS.length - 1, Math.max(0, nextIndex)));
    const distance = Math.abs(station - motionRef.current.position);
    lastInputRef.current = 0;
    moveTo(station, STATION_STIFFNESS / (1 + DISTANCE_SLOWDOWN * distance));
  }

  /** 用手縮放到指定的值 */
  function follow(zoom: number) {
    lastInputRef.current = performance.now();
    moveTo(zoom, HAND_STIFFNESS);
  }

  /** 依目前的速度滑行一小段再停下來 */
  function coast() {
    const { position, velocity } = motionRef.current;
    moveTo(position + velocity * COAST_SECONDS, COAST_STIFFNESS);
  }

  // 上一頁等操作使網址指向別的物體時跟著移動；自己寫入網址時 settledIndex 不是 null，可能已經要去下一站，不可拉回來
  const followUrl = useEffectEvent(() => {
    if (settledIndex === null && getNearestIndex(targetRef.current) !== urlIndex) {
      goTo(urlIndex);
    }
  });
  useEffect(() => followUrl(), [urlIndex]);

  return {
    index,
    initialZoom,
    hasMoved: settledIndex !== null,
    getTarget: () => targetRef.current,
    isMoving: () => requestRef.current !== 0,
    /** 這一格的縮放值；縮放途中先更新比例圖再回傳，一起畫的即時天體才不會慢一格 */
    getCurrent: () => {
      if (requestRef.current !== 0) {
        cancelAnimationFrame(requestRef.current);
        tick();
      }
      return motionRef.current.position;
    },
    redraw: draw,
    goTo,
    /** 往更大（1）或更小（-1）的下一站 */
    step: (direction: 1 | -1) => {
      const target = targetRef.current;
      const nearest = getNearestIndex(target);
      const isPast = (getStation(nearest) - target) * direction > REST_DISTANCE;
      goTo(isPast ? nearest : nearest + direction);
    },
    follow,
    coast,
  };
}

export type Zoom = ReturnType<typeof useZoom>;

interface GestureEvent extends UIEvent {
  scale: number;
}

function getTouchDistance([first, second]: TouchList | Touch[]): number {
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
}

/** 滑鼠滾一格的距離在各瀏覽器差很多，因此限制每次的變化；觸控板每次只有幾個像素 */
function getWheelChange({ deltaY, deltaMode }: WheelEvent): number {
  const pixels = deltaMode === WheelEvent.DOM_DELTA_PIXEL ? deltaY : deltaY * 20;
  return Math.min(60, Math.max(-60, pixels)) * 0.008;
}

/** 按住 Ctrl 或 ⌘ 的滾輪、觸控板縮放與雙指；其他手勢都留給頁面捲動 */
export function useZoomGestures(ref: RefObject<HTMLElement | null>, zoom: Zoom) {
  const latest = useEffectEvent(() => zoom);

  useEffect(() => {
    const element = ref.current!;
    let pinch: { distance: number; zoom: number } | null = null;
    let gestureZoom = 0;

    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        latest().follow(latest().getTarget() + getWheelChange(event));
      }
    };
    const handleTouchStart = ({ touches }: TouchEvent) => {
      pinch =
        touches.length === 2
          ? { distance: getTouchDistance(touches), zoom: latest().getTarget() }
          : null;
    };
    const handleTouchMove = (event: TouchEvent) => {
      if (pinch && event.touches.length === 2) {
        // 頁面已經在捲動時無法取消
        if (event.cancelable) {
          event.preventDefault();
        }
        const ratio = getTouchDistance(event.touches) / pinch.distance;
        latest().follow(pinch.zoom - Math.log10(ratio));
      }
    };
    const handleTouchEnd = () => {
      if (pinch) {
        pinch = null;
        latest().coast();
      }
    };
    // Safari 的觸控板縮放不會送出滾輪事件；iOS 也有這組事件，但已經由觸控處理
    const handleGestureStart = (event: Event) => {
      event.preventDefault();
      gestureZoom = latest().getTarget();
    };
    const handleGestureChange = (event: Event) => {
      event.preventDefault();
      if (!pinch) {
        latest().follow(gestureZoom - Math.log10((event as GestureEvent).scale));
      }
    };

    // 要能阻止瀏覽器放大整個頁面，因此不可是 passive
    const options = { passive: false };
    element.addEventListener("wheel", handleWheel, options);
    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchmove", handleTouchMove, options);
    element.addEventListener("touchend", handleTouchEnd);
    element.addEventListener("touchcancel", handleTouchEnd);
    element.addEventListener("gesturestart", handleGestureStart);
    element.addEventListener("gesturechange", handleGestureChange);
    return () => {
      element.removeEventListener("wheel", handleWheel);
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
      element.removeEventListener("touchcancel", handleTouchEnd);
      element.removeEventListener("gesturestart", handleGestureStart);
      element.removeEventListener("gesturechange", handleGestureChange);
    };
  }, [ref]);
}
