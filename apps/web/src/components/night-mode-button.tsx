import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { EyeIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useNightMode } from "@/hooks/use-night-mode";

/** 切到或關閉夜視模式；伺服器不知道主題，因此兩種文字都輸出，由 CSS 決定顯示哪一種 */
export function NightModeButton({
  className,
  onToggle,
}: {
  className?: string;
  onToggle?: () => void;
}) {
  const { t } = useTranslation();
  const { toggleNightMode } = useNightMode();

  return (
    <Button
      variant="outline"
      onClick={() => {
        toggleNightMode();
        onToggle?.();
      }}
      className={cn(
        "h-auto min-h-11 gap-2 px-4 py-2 text-left text-base whitespace-normal noscript:hidden",
        className,
      )}
    >
      <EyeIcon className="size-5" />
      <span className="in-[.night]:hidden">{t("theme.enterNight")}</span>
      <span className="hidden in-[.night]:inline">{t("theme.leaveNight")}</span>
    </Button>
  );
}
