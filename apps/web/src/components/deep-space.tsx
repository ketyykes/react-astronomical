import { cn } from "@react-astronomical/ui/lib/utils";
import type { ReactNode } from "react";

/**
 * 滿版的深色區塊，多半是頁首：太空是黑的，因此所有主題都用深色；列印時不印底色，改用亮色。
 * backdrop 是比內容寬的背景，左右超出的部分由 root 裁掉，上下由這裡裁掉，光暈才不會照到導覽列；group/space 內可用 data-live 判斷即時畫面出現了沒有
 */
export function DeepSpace({
  placement = "top",
  isLive = false,
  backdrop,
  className,
  children,
}: {
  // 頁首緊接著導覽列；頁面中間的區塊上下留一樣多
  placement?: "top" | "middle";
  isLive?: boolean;
  backdrop?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-bleed
      data-live={isLive || undefined}
      className={cn(
        "dark group/space relative overflow-y-clip text-foreground scheme-dark print:scheme-light",
        placement === "top" ? "-mt-8 pt-8 pb-10" : "py-12 lg:py-16",
      )}
    >
      <div className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 bg-background print:hidden">
        {backdrop}
      </div>
      <div className={cn("relative", className)}>{children}</div>
    </div>
  );
}
