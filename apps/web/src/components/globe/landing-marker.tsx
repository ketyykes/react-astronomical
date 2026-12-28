import { cn } from "@react-astronomical/ui/lib/utils";
import type { CSSProperties, Ref } from "react";
import { Link, useSearchParams } from "react-router";

/** 選取任務的網址參數，保留其他參數；選擇寫在網址，所有選項都是連結，沒有 JavaScript 也能用 */
export function useSiteSearch() {
  const [searchParams] = useSearchParams();

  return (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("site", id);
    return `?${next}`;
  };
}

/** 登陸地點的記號：菱形是要特別標出的任務，圓點是其他任務 */
export function LandingDot({ isAccent }: { isAccent: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-2.5 shrink-0 border border-background",
        isAccent ? "rotate-45 bg-primary" : "rounded-full bg-foreground",
      )}
    />
  );
}

/**
 * 球體與平面地圖上的登陸地點，以自己的左上角對準地點；名稱只在選取、指到或 data-labeled 時顯示，
 * data-side 決定名稱在哪一側
 */
export function LandingMarker({
  id,
  name,
  isAccent,
  isSelected,
  side,
  style,
  ref,
}: {
  id: string;
  name: string;
  isAccent: boolean;
  isSelected: boolean;
  side: "left" | "right";
  style?: CSSProperties;
  ref?: Ref<HTMLLIElement>;
}) {
  const getSiteSearch = useSiteSearch();

  return (
    <li
      ref={ref}
      data-side={side}
      style={style}
      className={cn(
        "group absolute top-0 left-0 size-0 focus-within:z-20 hover:z-20",
        isSelected && "z-10",
      )}
    >
      <Link
        to={{ search: getSiteSearch(id) }}
        replace
        preventScrollReset
        draggable={false}
        aria-current={isSelected ? "true" : undefined}
        className={cn(
          "absolute -top-3 -left-3 flex size-6 items-center justify-center rounded-full outline-ring focus-visible:outline-2",
          // 已選取的不必再點，讓點擊落到被它蓋住的鄰近標記
          isSelected && "pointer-events-none border-2 border-primary",
        )}
      >
        <LandingDot isAccent={isAccent} />
        <span
          className={cn(
            "absolute top-1/2 -translate-y-1/2 bg-background/85 px-1.5 py-0.5 text-xs whitespace-nowrap text-foreground",
            "group-data-[side=left]:right-full group-data-[side=left]:mr-0.5 group-data-[side=right]:left-full group-data-[side=right]:ml-0.5",
            "pointer-events-none opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 group-data-labeled:opacity-100",
            isSelected && "font-bold opacity-100",
          )}
        >
          {name}
        </span>
      </Link>
    </li>
  );
}
