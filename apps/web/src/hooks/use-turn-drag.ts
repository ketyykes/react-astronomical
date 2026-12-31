import { type KeyboardEvent, type PointerEvent, useRef } from "react";

import { getRadiansPerPixel } from "@/lib/webgl/view-angle";

const KEY_STEP = (4 * Math.PI) / 180;
// 方向鍵對應的水平與垂直轉動
const KEY_TURNS: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, KEY_STEP],
  ArrowDown: [0, -KEY_STEP],
};

// 觸控移動超過這個距離（像素）才判斷是橫向拖曳還是直向捲動
const TOUCH_THRESHOLD = 8;

interface Drag {
  x: number;
  y: number;
  // 滑鼠一按下就能轉動；觸控要先確認是橫向拖曳
  isTurning: boolean;
}

/**
 * 用拖曳與方向鍵轉動畫面。元素要設 touch-pan-y：直向滑動仍是捲動頁面，橫向拖曳才轉動。
 * onTurn 的單位是弧度；按右、上方向鍵或往左、往下拖曳時為正。
 * getScale 是拖曳一個像素轉動的弧度，預設依透視的視角
 */
export function useTurnDrag(
  onTurn: (yaw: number, pitch: number) => void,
  getScale = (element: HTMLElement) => getRadiansPerPixel(element.clientHeight),
) {
  const dragRef = useRef<Drag | null>(null);

  function endDrag() {
    dragRef.current = null;
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.isPrimary && event.button === 0) {
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
          x: event.clientX,
          y: event.clientY,
          isTurning: event.pointerType === "mouse",
        };
      }
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const previous = dragRef.current;
      if (!previous || !event.isPrimary) {
        return;
      }
      const x = event.clientX - previous.x;
      const y = event.clientY - previous.y;
      if (!previous.isTurning && Math.hypot(x, y) < TOUCH_THRESHOLD) {
        return;
      }
      // 直向手勢是在捲動頁面，瀏覽器接手之前也不能轉動
      if (!previous.isTurning && Math.abs(x) <= Math.abs(y)) {
        endDrag();
        return;
      }
      dragRef.current = { x: event.clientX, y: event.clientY, isTurning: true };
      // 確認是橫向拖曳之前的移動不算，畫面才不會跳一下
      if (previous.isTurning) {
        const scale = getScale(event.currentTarget);
        onTurn(-x * scale, y * scale);
      }
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onKeyDown(event: KeyboardEvent) {
      const turn = KEY_TURNS[event.key];
      if (turn) {
        event.preventDefault();
        onTurn(...turn);
      }
    },
  };
}
