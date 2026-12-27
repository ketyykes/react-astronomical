import { cn } from "@react-astronomical/ui/lib/utils";

const HOUR_MARKS = Array.from({ length: 12 }, (_, index) => index * 30);
// 以光速的 90% 飛行時，地球的時鐘走完一圈，太空船上的走了 √(1 − 0.9²) 圈
const CLOCKS = [
  { x: 105, turns: 1, className: "text-foreground" },
  { x: 215, turns: 0.436, className: "text-primary" },
];

/** 時間膨脹的示意圖：兩個走得不一樣快的時鐘，比例與蟲洞的圖相同 */
export function DilationGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 320 180" className="block w-full bg-sky">
      {CLOCKS.map(({ x, turns, className }) => (
        <g
          key={x}
          transform={`translate(${x} 90)`}
          className={cn("fill-none stroke-current", className)}
        >
          {/* 半徑的兩倍當線寬，圓弧就會填滿成扇形 */}
          <circle
            r="20"
            pathLength="100"
            strokeWidth="40"
            strokeDasharray={`${100 * turns} 100`}
            transform="rotate(-90)"
            className="opacity-20"
          />
          <circle r="44" />
          {HOUR_MARKS.map((angle) => (
            <path key={angle} d="M0 -40V-44" transform={`rotate(${angle})`} />
          ))}
          <path
            d="M0 0V-36"
            strokeWidth="3"
            strokeLinecap="round"
            transform={`rotate(${360 * turns})`}
          />
          <circle r="3" className="fill-current stroke-none" />
        </g>
      ))}
    </svg>
  );
}
