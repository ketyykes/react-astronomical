import { useEffect, useRef } from "react";

import type { Exoplanet } from "@/lib/exoplanets/exoplanets";

import { getPixel } from "../chart-scale";

// 圖愈窄點愈小，才不會擠成一片；以下是圖寬至少 WIDE_WIDTH 時的半徑（像素）
const DOT_RADIUS = 1.5;
const RING_RADIUS = 2.2;
const WIDE_WIDTH = 560;
const MIN_SCALE = 0.65;
// 重疊愈多愈亮，看得出哪裡密集
const DOT_OPACITY = 0.55;
const RING_OPACITY = 0.4;

function draw(canvas: HTMLCanvasElement, planets: Exoplanet[]) {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }
  const size = { width: canvas.clientWidth, height: canvas.clientHeight };
  const ratio = window.devicePixelRatio;
  canvas.width = Math.round(size.width * ratio);
  canvas.height = Math.round(size.height * ratio);
  context.scale(ratio, ratio);
  const scale = Math.min(Math.max(size.width / WIDE_WIDTH, MIN_SCALE), 1);

  // 顏色跟著主題，由 text-star 決定
  const { color } = getComputedStyle(canvas);
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineWidth = 0.8;
  for (const planet of planets) {
    const pixel = getPixel(planet, size);
    if (!pixel) {
      continue;
    }
    context.beginPath();
    if (planet.isRadiusEstimated) {
      context.globalAlpha = RING_OPACITY;
      context.arc(pixel.x, pixel.y, RING_RADIUS * scale, 0, 2 * Math.PI);
      context.stroke();
    } else {
      context.globalAlpha = DOT_OPACITY;
      context.arc(pixel.x, pixel.y, DOT_RADIUS * scale, 0, 2 * Math.PI);
      context.fill();
    }
  }
}

/** 縮放比例改變時呼叫 onChange；媒體查詢只能比對固定的比例，因此每次改變後要重新建立 */
function watchPixelRatio(onChange: () => void, signal: AbortSignal) {
  const media = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
  media.addEventListener(
    "change",
    () => {
      onChange();
      watchPixelRatio(onChange, signal);
    },
    { once: true, signal },
  );
}

/** 把幾千顆行星畫在同一張畫布上；大小、縮放比例與主題改變，以及列印時重畫 */
export function PlanetPoints({ planets }: { planets: Exoplanet[] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const redraw = () => draw(canvas, planets);
    // 開始觀察時會先通知一次，因此不必另外畫第一次
    const sizeObserver = new ResizeObserver(redraw);
    sizeObserver.observe(canvas);
    // next-themes 以 <html> 的 class 切換主題
    const themeObserver = new MutationObserver(redraw);
    themeObserver.observe(document.documentElement, { attributeFilter: ["class"] });
    const controller = new AbortController();
    // 列印一律使用亮色主題的顏色
    window.matchMedia("print").addEventListener("change", redraw, { signal: controller.signal });
    watchPixelRatio(redraw, controller.signal);
    return () => {
      controller.abort();
      sizeObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [planets]);

  return <canvas ref={ref} className="absolute inset-0 size-full text-star" />;
}
