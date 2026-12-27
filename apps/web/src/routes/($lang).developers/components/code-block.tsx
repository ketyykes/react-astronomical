import { Button } from "@react-astronomical/ui/components/button";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

const MESSAGE_DURATION = 2000;

function CopyButton({ name, code }: { name: string; code: string }) {
  const { t } = useTranslation("developers");
  // 沒有 JavaScript，或瀏覽器在非 HTTPS 網頁停用剪貼簿時不顯示按鈕
  const [isAvailable, setIsAvailable] = useState(false);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => setIsAvailable(Boolean(navigator.clipboard)), []);

  useEffect(() => {
    if (status === "idle") {
      return;
    }
    const timer = setTimeout(() => setStatus("idle"), MESSAGE_DURATION);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  if (!isAvailable) {
    return null;
  }
  return (
    <>
      <Button variant="ghost" onClick={copy} className="absolute top-0 right-0 h-10 px-3 text-sm">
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
