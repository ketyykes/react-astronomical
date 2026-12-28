import type { ReactNode } from "react";

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-pretty tabular-nums">{children}</dd>
    </div>
  );
}

/** 取最長的文字；看不見的那一份用它撐出高度，切換行星時版面不會移動 */
export function getLongest(texts: string[]): string {
  return texts.reduce((longest, text) => (text.length > longest.length ? text : longest));
}
