import { cn } from "@react-astronomical/ui/lib/utils";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { getStatusName } from "./format-launch";

/** 實心是已確認、飛行中或成功，空心是還可能變動，叉號是失敗；形狀之外都有文字 */
export function LaunchStatus({ status }: { status: string }) {
  const { t } = useTranslation("launches");
  const isFirm = ["Go", "In Flight", "Success", "Deployed"].includes(status);
  const hasFailed = status === "Failure" || status === "Partial Failure";

  return (
    <span className="inline-flex items-center gap-2">
      {hasFailed ? (
        <X aria-hidden className="-mx-0.5 size-3.5 shrink-0" strokeWidth={3} />
      ) : (
        <span
          className={cn(
            "size-2.5 shrink-0 rounded-full border-2 border-foreground",
            isFirm && "bg-foreground",
          )}
        />
      )}
      {getStatusName(t, status)}
    </span>
  );
}
