import { type RefObject, useEffect, useRef } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";

import type { Zoom } from "../use-zoom";
import type { ChartBox, ScaleRenderer } from "./scale-renderer";

export interface LiveScaleProps {
  // 比例圖的 svg 在這裡面，即時的天體要和它對齊
  chartRef: RefObject<HTMLElement | null>;
  zoom: Pick<Zoom, "isMoving" | "getCurrent">;
}

/** 畫在比例圖後面的天體；名稱、標示線與點選仍由比例圖負責。程式較大，頁面載入完才下載 */
export default function LiveScale({ chartRef, zoom }: LiveScaleProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<ChartBox>({ left: 0, top: 0, width: 0, height: 0 });

  // 比例圖的位置只在版面改變時重新量
  useEffect(() => {
    const stage = stageRef.current!;
    const chart = chartRef.current!.querySelector("svg")!;
    const measure = () => {
      const from = stage.getBoundingClientRect();
      const { left, top, width, height } = chart.getBoundingClientRect();
      boxRef.current = { left: left - from.left, top: top - from.top, width, height };
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(chart);
    return () => observer.disconnect();
  }, [chartRef]);

  useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createScaleRenderer } = await import("./scale-renderer");
      return createScaleRenderer(canvas, isForced);
    },
    isBusy: zoom.isMoving,
    draw(renderer: ScaleRenderer, clock) {
      renderer.draw(zoom.getCurrent(), boxRef.current, clock);
    },
  });

  return <div ref={stageRef} className="absolute inset-0" />;
}
