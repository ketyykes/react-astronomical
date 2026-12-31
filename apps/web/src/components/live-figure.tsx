import { cn } from "@react-astronomical/ui/lib/utils";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { getRadiansPerPixel, type LensRenderer } from "@/lib/webgl/lens-renderer";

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
 * 可以拖曳與用方向鍵操作的即時畫面，只在畫面需要改變時重繪；
 * 底下的靜態圖由伺服器輸出，不執行 JavaScript 或無法即時繪製時也看得到
 */
export function LiveFigure<View>({
  view,
  createRenderer,
  src,
  alt,
  label,
  caption,
  hint,
  action,
  isLive,
  onLiveChange,
  onVisibleChange,
  onTurn,
}: {
  view: View;
  // 掛載期間不可改變
  createRenderer: (canvas: HTMLCanvasElement) => LensRenderer<View> | null;
  // 16:9 的靜態圖
  src: string;
  alt: string;
  label: string;
  caption: string;
  hint: string;
  // 疊在右上角的主要操作，不必捲動就看得到
  action?: ReactNode;
  // null 表示還不知道瀏覽器能不能顯示即時畫面
  isLive: boolean | null;
  onLiveChange: (isLive: boolean) => void;
  onVisibleChange: (isVisible: boolean) => void;
  // 弧度；按右、上方向鍵或往左、往下拖曳時為正，由頁面決定怎麼轉動
  onTurn: (yaw: number, pitch: number) => void;
}) {
  const hintId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<LensRenderer<View> | null>(null);
  const isVisibleRef = useRef(true);
  const dragRef = useRef<Drag | null>(null);

  // 離開視窗時不繪製，回來時再補畫
  const drawLatest = useEffectEvent(() => {
    if (isVisibleRef.current) {
      rendererRef.current?.draw(view);
    }
  });
  const handleLiveChange = useEffectEvent(onLiveChange);
  const handleVisibleChange = useEffectEvent(onVisibleChange);

  useEffect(() => {
    const stage = stageRef.current!;
    // 釋放過的環境無法在同一個 canvas 重建，因此每次掛載都建立新的
    const canvas = document.createElement("canvas");
    canvas.className = "block size-full effects:animate-in effects:fade-in effects:duration-500";

    const start = () => {
      rendererRef.current = createRenderer(canvas);
      if (rendererRef.current) {
        stage.append(canvas);
        drawLatest();
      }
      handleLiveChange(rendererRef.current !== null);
    };
    // 顯示卡重設等情況會失去環境，先換回靜態圖，恢復後重新建立
    const handleLost = (event: Event) => {
      event.preventDefault();
      rendererRef.current = null;
      canvas.remove();
      handleLiveChange(false);
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", start);
    // 延後到下一個畫面更新，讓頁面先完成顯示
    const request = requestAnimationFrame(start);

    const resizeObserver = new ResizeObserver(() => drawLatest());
    resizeObserver.observe(stage);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisibleRef.current = entry.isIntersecting;
      handleVisibleChange(entry.isIntersecting);
      drawLatest();
    });
    intersectionObserver.observe(stage);

    return () => {
      cancelAnimationFrame(request);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", start);
      canvas.remove();
      rendererRef.current?.destroy();
      rendererRef.current = null;
    };
  }, [createRenderer]);

  // 每個畫面更新最多繪製一次；拖曳時一次更新之內可能會轉動好幾次
  useEffect(() => {
    const request = requestAnimationFrame(() => drawLatest());
    return () => cancelAnimationFrame(request);
  }, [view]);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.isPrimary && event.button === 0) {
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        x: event.clientX,
        y: event.clientY,
        isTurning: event.pointerType === "mouse",
      };
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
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
      const scale = getRadiansPerPixel(event.currentTarget.clientHeight);
      onTurn(-x * scale, y * scale);
    }
  }

  function endDrag() {
    dragRef.current = null;
  }

  function handleKeyDown(event: KeyboardEvent) {
    const turn = KEY_TURNS[event.key];
    if (turn) {
      event.preventDefault();
      onTurn(...turn);
    }
  }

  return (
    <figure>
      <div className="relative aspect-square max-h-[80svh] w-full bg-black sm:aspect-video">
        <img
          src={src}
          alt={alt}
          aria-hidden={isLive === true || undefined}
          width={1280}
          height={720}
          fetchPriority="high"
          className="size-full object-cover"
        />
        <div
          ref={stageRef}
          role="application"
          aria-label={label}
          aria-describedby={hintId}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={handleKeyDown}
          // 直向滑動仍用來捲動頁面、雙指仍可縮放，橫向拖曳才轉動
          className={cn(
            "absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom outline-ring select-none focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing",
            isLive !== true && "invisible",
          )}
        />
        {isLive !== false && action && (
          <div
            data-md-skip
            className="absolute inset-x-3 top-3 flex justify-end pointer-events-none *:pointer-events-auto noscript:hidden"
          >
            {action}
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
        {caption}
        {isLive !== false && (
          <span id={hintId} data-md-skip className="block noscript:hidden">
            {hint}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
