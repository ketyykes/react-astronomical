import { cn } from "@react-astronomical/ui/lib/utils";

/** 圖上的記號：實心圓點是測量過的大小、空心圓是推估的、菱形是太陽系的行星、外圈是選取的行星 */
export function PlanetMark({
  kind,
  className,
}: {
  kind: "measured" | "estimated" | "solarSystem" | "selected";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-kind={kind}
      className={cn(
        "block shrink-0",
        kind === "measured" && "size-1.5 rounded-full bg-star",
        kind === "estimated" && "size-2 rounded-full border border-star",
        kind === "solarSystem" && "size-2.5 rotate-45 border border-sky bg-planet",
        kind === "selected" && "size-4.5 rounded-full border-2 border-primary",
        className,
      )}
    />
  );
}
