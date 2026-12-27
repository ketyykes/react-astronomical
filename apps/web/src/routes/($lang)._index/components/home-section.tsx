import { type ReactNode, useId } from "react";

/** 首頁的內容區塊：桌面左欄是標題與說明，右欄對齊星圖 */
export function HomeSection({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="grid gap-x-12 gap-y-6 border-t pt-8 lg:grid-cols-[5fr_7fr]"
    >
      <div>
        <h2 id={titleId} className="text-2xl font-bold">
          {title}
        </h2>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground lg:max-w-xs">
          {note}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
