import type { ComponentProps } from "react";

/** 畫在細線上的滑桿 */
export function RangeSlider(props: Omit<ComponentProps<"input">, "type" | "className">) {
  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-foreground" />
      {/* 左右各超出半個滑鈕，滑鈕中心才會對齊頁面在下方畫的刻度 */}
      <input
        type="range"
        className="relative -mx-3 block h-11 w-[calc(100%+1.5rem)] cursor-pointer appearance-none bg-transparent outline-none [&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-background [&::-moz-range-thumb]:bg-primary [&::-moz-range-track]:bg-transparent [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-background [&::-webkit-slider-thumb]:bg-primary focus-visible:[&::-moz-range-thumb]:outline-2 focus-visible:[&::-moz-range-thumb]:outline-ring focus-visible:[&::-webkit-slider-thumb]:outline-2 focus-visible:[&::-webkit-slider-thumb]:outline-ring"
        {...props}
      />
    </div>
  );
}
