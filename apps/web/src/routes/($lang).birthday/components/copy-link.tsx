import { Button } from "@react-astronomical/ui/components/button";
import { useTranslation } from "react-i18next";

import { useCopy } from "@/hooks/use-copy";

/** 複製目前結果的網址；需要 JavaScript */
export function CopyLink() {
  const { t } = useTranslation("birthday");
  const { status, copy } = useCopy();

  return (
    <div data-md-skip className="noscript:hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          variant="outline"
          onClick={() => copy(window.location.href)}
          className="h-11 rounded-sm border-foreground px-4 text-base dark:border-foreground"
        >
          {t("share.copy")}
        </Button>
        <span role="status">{status !== "idle" && t(`share.${status}`)}</span>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("share.note")}
      </p>
    </div>
  );
}
