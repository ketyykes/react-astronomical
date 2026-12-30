import { cn } from "@react-astronomical/ui/lib/utils";
import { Trans, useTranslation } from "react-i18next";

import { SAFETY_ID } from "./eclipse-safety";

/** 一句護眼提醒，連到頁面下方的完整說明 */
export function SafetyLink({
  i18nKey,
  className,
}: {
  i18nKey:
    | "detail.solarSafety.reminder"
    | "detail.solarSafety.reminderTotal"
    | "detail.totality.safety";
  className?: string;
}) {
  const { t } = useTranslation("eclipses");

  return (
    <p className={cn("text-pretty", className)}>
      <Trans
        t={t}
        i18nKey={i18nKey}
        components={{
          safety: (
            <a
              href={`#${SAFETY_ID}`}
              className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
            />
          ),
        }}
      />
    </p>
  );
}
