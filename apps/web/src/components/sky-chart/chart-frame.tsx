// 仰角 30 與 60 度在立體投影上的半徑：100 × tan(天頂距 / 2)
const ALTITUDE_RADII = [57.7, 26.8];

/** 星圖底色、仰角同心圓、外圈雙線與每 10 度的方位刻度 */
export function ChartFrame() {
  return (
    <>
      <circle r="100" className="fill-sky" />
      <g className="fill-none stroke-constellation/45">
        {ALTITUDE_RADII.map((radius) => (
          <circle key={radius} r={radius} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g className="fill-none stroke-foreground">
        <circle r="100" vectorEffect="non-scaling-stroke" />
        <circle r="103" vectorEffect="non-scaling-stroke" />
        {/* 以虛線畫刻度：一圈長度設為 360，每 10 度與每 30 度各一短線。
            起點移到兩個刻度之間，避免接縫處出現重複的短線 */}
        <circle
          r="101.5"
          strokeWidth="3"
          pathLength="360"
          strokeDasharray="0.25 9.75"
          strokeDashoffset="-4.875"
          transform="rotate(5)"
        />
        <circle
          r="104"
          strokeWidth="2"
          pathLength="360"
          strokeDasharray="0.25 29.75"
          strokeDashoffset="-24.875"
          transform="rotate(5)"
        />
      </g>
    </>
  );
}
