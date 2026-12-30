import { type ReactNode, useId } from "react";

/** 頁面的內容區塊：桌面左欄是標題與說明，右欄是內容 */
export function ContentSection({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="grid grid-cols-1 gap-x-12 gap-y-6 border-t pt-8 lg:grid-cols-[5fr_7fr]"
    >
      {/* 右欄很長時，標題與說明留在畫面上 */}
      <div className="lg:sticky lg:top-8 lg:self-start">
        <h2 id={titleId} className="text-2xl font-bold text-balance">
          {title}
        </h2>
        {note && (
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground lg:max-w-xs">
            {note}
          </p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
