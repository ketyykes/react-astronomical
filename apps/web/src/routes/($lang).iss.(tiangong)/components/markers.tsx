import { cn } from "@react-astronomical/ui/lib/utils";

// 平面地圖、立體地球與圖例共用的標記，由使用的地方縮小到適合的大小

export function IssMarker({ className }: { className: string }) {
  return (
    <g className={className}>
      <circle r="17" strokeWidth="2.5" className="fill-planet/20 stroke-planet" />
      <circle r="8" className="fill-planet" />
    </g>
  );
}

export function CityMarker({ className }: { className: string }) {
  return (
    <path
      d="M0 -11L11 0L0 11L-11 0Z"
      strokeWidth="3.5"
      className={cn("fill-secondary stroke-foreground", className)}
    />
  );
}
