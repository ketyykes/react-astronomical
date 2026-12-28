import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";

// 使用星圖的元件以這個 CSS 變數設定順時針轉動的角度，不需要重新渲染
export const CHART_TURN_VARIABLE = "--chart-turn";

/** 整張星圖繞著天頂轉動 */
export const TURN_STYLE = { transform: `rotate(var(${CHART_TURN_VARIABLE}, 0deg))` };

const UPRIGHT = `rotate(calc(-1 * var(${CHART_TURN_VARIABLE}, 0deg)))`;

/** 連結以自己的中心轉正 */
export const UPRIGHT_STYLE = { transform: UPRIGHT };

/** 以星圖座標上的一點為軸轉正。直接寫在 transform 內，不依賴各瀏覽器對 SVG transform-origin 的解讀 */
export function getUprightStyle({ x, y }: ChartPoint) {
  return { transform: `translate(${x}px, ${y}px) ${UPRIGHT} translate(${-x}px, ${-y}px)` };
}
