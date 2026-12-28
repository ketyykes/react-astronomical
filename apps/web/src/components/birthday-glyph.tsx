// 夏季的天鵝座、天琴座與天鷹座，座標以星圖中心為原點；北在上、東在左
const LINES =
  "M-30 -36L-22 -23L-9 -7L7 9M-37 -10L-22 -23L-5 -33M30 -28L25 -19L20 -3L28 0L33 -16L25 -19M-16 50L0 42L19 33M0 42L15 58";
const STARS = [
  { diameter: 5, d: "M-30 -36h0M0 42h0" },
  { diameter: 3.4, d: "M-22 -23h0M7 9h0M-37 -10h0M-5 -33h0M20 -3h0M28 0h0M19 33h0M-16 50h0" },
  {
    diameter: 2.2,
    d: "M-9 -7h0M25 -19h0M33 -16h0M15 58h0M-52 14h0M-34 32h0M48 14h0M52 -32h0M-6 -60h0",
  },
];

/** 生日星空的示意圖：一張星圖，標出其中一顆星（織女星）；比例與蟲洞的圖相同 */
export function BirthdayGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 320 180" className="block w-full bg-sky">
      <g transform="translate(160 90)" className="fill-none">
        <g className="stroke-constellation">
          <circle r="20" className="opacity-45" />
          <circle r="43" className="opacity-45" />
          <path d={LINES} />
        </g>
        <circle r="74" className="stroke-foreground" />
        <circle
          r="77"
          strokeWidth="6"
          pathLength="360"
          strokeDasharray="0.8 29.2"
          strokeDashoffset="0.4"
          className="stroke-foreground"
        />
        <g strokeLinecap="round" className="stroke-star">
          {STARS.map(({ diameter, d }) => (
            <path key={diameter} d={d} strokeWidth={diameter} />
          ))}
        </g>
        <path
          d="M0 -13Q1.4 -1.4 13 0Q1.4 1.4 0 13Q-1.4 1.4 -13 0Q-1.4 -1.4 0 -13Z"
          transform="translate(30 -28)"
          className="fill-primary"
        />
      </g>
    </svg>
  );
}
