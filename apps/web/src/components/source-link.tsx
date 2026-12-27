import type { ReactNode } from "react";

/** 文字由 Trans 填入 */
export function SourceLink({ href, children }: { href: string; children?: ReactNode }) {
  return (
    <a
      href={href}
      rel="noreferrer"
      className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
    >
      {children}
    </a>
  );
}
