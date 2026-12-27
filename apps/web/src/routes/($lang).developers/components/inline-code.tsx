import type { ReactNode } from "react";

/** 內文裡的欄位名稱；文字由 Trans 填入 */
export function InlineCode({ children }: { children?: ReactNode }) {
  return <code className="text-[0.9em] break-words">{children}</code>;
}
