import type { SizeClass } from "@/lib/asteroids/asteroid";

// 點的半徑（像素）
const RADII: Record<SizeClass, number> = {
  car: 2,
  bus: 3,
  airliner: 4.25,
  footballField: 6,
  skyscraper: 8,
  mountain: 10,
};

/** 代表估計大小的點；大小不明時是空心的。圖與清單共用 */
export function SizeDot({ sizeClass }: { sizeClass: SizeClass | null }) {
  if (!sizeClass) {
    return <circle r="3" strokeWidth="1.5" className="fill-none stroke-planet" />;
  }
  return <circle r={RADII[sizeClass]} className="fill-planet" />;
}
