import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { getStatusName } from "./format-launch";

/** 實心是已確認或飛行中，空心是還可能變動 */
export function LaunchStatus({ status }: { status: string }) {
  const { t } = useTranslation("launches");
  const isFirm = status === "Go" || status === "In Flight";

  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={cn(
          "size-2.5 shrink-0 rounded-full border-2 border-planet",
          isFirm && "bg-planet",
        )}
      />
      {getStatusName(t, status)}
    </span>
  );
}
