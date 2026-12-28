import { Button } from "@react-astronomical/ui/components/button";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { useCopy } from "@/hooks/use-copy";

function CopyButton({ name, code }: { name: string; code: string }) {
  const { t } = useTranslation("developers");
  // 沒有 JavaScript，或瀏覽器在非 HTTPS 網頁停用剪貼簿時不顯示按鈕
  const [isAvailable, setIsAvailable] = useState(false);
  const { status, copy } = useCopy();

  useEffect(() => setIsAvailable(Boolean(navigator.clipboard)), []);

  if (!isAvailable) {
    return null;
  }
  return (
    <>
      <Button
        variant="ghost"
        onClick={() => copy(code)}
        className="absolute top-0 right-0 h-10 px-3 text-sm"
      >
        <span>
          {t(`copy.${status}`)} <span className="sr-only">{name}</span>
        </span>
      </Button>
      <span role="status" className="sr-only">
        {status !== "idle" && t(`copy.${status}`)}
      </span>
    </>
  );
}

/** 可複製的範例；長行在框內橫向捲動 */
export function CodeBlock({ name, code }: { name: string; code: string }) {
  const nameId = useId();

  return (
    <figure aria-labelledby={nameId} className="relative border">
      <figcaption
        id={nameId}
        className="flex min-h-10 items-center border-b py-2 pr-24 pl-4 text-sm text-muted-foreground"
      >
        {name}
      </figcaption>
      <CopyButton name={name} code={code} />
      {/* 可用鍵盤聚焦後捲動 */}
      <pre
        tabIndex={0}
        role="group"
        aria-labelledby={nameId}
        className="overflow-x-auto p-4 text-sm leading-relaxed outline-ring focus-visible:outline-2"
      >
        <code>{code}</code>
      </pre>
    </figure>
  );
}
