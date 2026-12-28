/** 半徑 0.5 的圓上，兩個高度之間的橫帶 */
function getBand(top: number, bottom: number): string {
  const getHalfWidth = (y: number) => Math.sqrt(0.25 - y * y).toFixed(3);
  const start = getHalfWidth(top);
  const end = getHalfWidth(bottom);
  return `M-${start} ${top}H${start}A.5 .5 0 0 1 ${end} ${bottom}H-${end}A.5 .5 0 0 1 -${start} ${top}Z`;
}

const JUPITER_BANDS = [
  [-0.38, -0.33],
  [-0.2, -0.09],
  [0.06, 0.17],
  [0.27, 0.31],
]
  .map(([top, bottom]) => getBand(top, bottom))
  .join("");

/** 直徑為 1 的木星 */
export function JupiterDisc() {
  return (
    <>
      <circle r=".5" className="fill-[oklch(0.78_0.07_70)]" />
      <path d={JUPITER_BANDS} className="fill-[oklch(0.62_0.09_50)]" />
      <ellipse cx=".2" cy=".2" rx=".075" ry=".045" className="fill-[oklch(0.58_0.14_35)]" />
    </>
  );
}

// 地球的直徑，單位是 viewBox 的長度；其他兩個依真實比例
const EARTH = 9;

/** 大小比較的示意圖：地球、木星與太陽的邊緣，比例與蟲洞的圖相同 */
export function ScaleGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 320 180" className="block w-full bg-sky">
      <circle cx="36" cy="90" r={EARTH / 2} className="fill-[oklch(0.58_0.11_245)]" />
      <g transform={`translate(122 90) scale(${EARTH * 11.21})`}>
        <JupiterDisc />
      </g>
      <circle
        cx={216 + (EARTH * 109.1) / 2}
        cy="90"
        r={(EARTH * 109.1) / 2}
        className="fill-[oklch(0.82_0.15_85)]"
      />
    </svg>
  );
}
