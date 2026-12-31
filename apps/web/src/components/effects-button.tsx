import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { SparklesIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { setEffects, useEffects } from "@/hooks/use-effects";

/** 開啟或關閉全站的動態特效 */
export function EffectsButton({
  className,
  onToggle,
}: {
  className?: string;
  onToggle?: () => void;
}) {
  const { t } = useTranslation();
  const isOn = useEffects() === "on";

  return (
    <Button
      variant="outline"
      onClick={() => {
        setEffects(!isOn);
        onToggle?.();
      }}
      className={cn("h-auto min-h-11 gap-2 px-4 py-2 text-base noscript:hidden", className)}
    >
      <SparklesIcon className="size-5" />
      {t(isOn ? "effects.turnOff" : "effects.turnOn")}
    </Button>
  );
}
