import { cn } from "@react-astronomical/ui/lib/utils";

// 每條流星的方向（度）與離輻射點的起訖距離
const METEORS = [
  [15, 4, 9],
  [68, 5, 11],
  [118, 3.5, 7],
  [165, 5, 11],
  [218, 4, 9.5],
  [262, 5, 11],
  [318, 4.5, 8],
];

/** 流星由輻射點往外散開的示意圖；純裝飾，名稱另以文字說明 */
export function MeteorGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden className={cn("shrink-0", className)}>
      {METEORS.map(([angle, from, to]) => (
        // 越往外越粗，像流星的頭部
        <path
          key={angle}
          d={`M${from} 0L${to} -0.9A0.9 0.9 0 0 1 ${to} 0.9Z`}
          transform={`rotate(${angle})`}
          className="fill-star"
        />
      ))}
    </svg>
  );
}
