import type { ReactNode } from "react";

/** 只占高度，看不見也唸不到；和看得見的內容疊在一起，內容變長變短時版面不動 */
export function Spacer({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden inert data-md-skip className="invisible print:hidden">
      {children}
    </div>
  );
}
