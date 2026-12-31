import { cn } from "@react-astronomical/ui/lib/utils";
import type { ReactNode } from "react";

/**
 * 滿版的深色頁首：太空是黑的，因此所有主題都用深色；列印時不印底色，改用亮色。
 * backdrop 是比內容寬的背景，左右超出的部分由 root 裁掉，上下由這裡裁掉，光暈才不會照到導覽列；group/space 內可用 data-live 判斷即時畫面出現了沒有
 */
export function DeepSpace({
  isLive,
  backdrop,
  className,
  children,
}: {
  isLive: boolean;
  backdrop?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-bleed
      data-live={isLive || undefined}
      className="dark group/space relative overflow-y-clip -mt-8 pt-8 pb-10 text-foreground scheme-dark print:scheme-light"
    >
      <div className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 bg-background print:hidden">
        {backdrop}
      </div>
      <div className={cn("relative", className)}>{children}</div>
    </div>
  );
}
