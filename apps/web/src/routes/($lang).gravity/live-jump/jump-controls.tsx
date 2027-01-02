import { Button } from "@react-astronomical/ui/components/button";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";
import { getJump, WORLDS, type WorldId } from "@/lib/physics/gravity";

/** 跳了多高、多久落地，以及選星球的按鈕。沒有 onChange 時只用來預留高度 */
export function JumpControls({
  world,
  isJumping = false,
  onChange,
  onJump,
}: {
  world: WorldId;
  isJumping?: boolean;
  onChange?: (world: WorldId) => void;
  onJump?: () => void;
}) {
  const { t } = useTranslation("gravity");
  const { locale } = useLocale();
  const { height, time } = getJump(WORLDS.find(({ id }) => id === world)!.ratio);

  return (
    <div className="tabular-nums">
      <p role="status">
        <span className="mr-3 text-2xl font-bold sm:text-3xl">
          {t("there.result", {
            world: t(`worlds.${world}`),
            height: formatNumber(height, locale, 2),
          })}
        </span>
        <span className="inline-block">
          {t("there.landing", { time: formatNumber(time, locale, 2) })}
        </span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          onClick={onJump}
          disabled={isJumping}
          // 跳的時候保留鍵盤焦點
          focusableWhenDisabled
          className="h-11 rounded-sm px-6 text-base aria-disabled:opacity-50 max-sm:w-full"
        >
          {t("there.again")}
        </Button>
        <div role="group" aria-label={t("there.choose")} className="contents">
          {WORLDS.map(({ id }) => (
            <Button
              key={id}
              variant="outline"
              onClick={() => onChange?.(id)}
              aria-pressed={id === world}
              className="h-11 rounded-sm px-3 text-base aria-pressed:border-foreground aria-pressed:font-bold sm:px-4"
            >
              {t(`worlds.${id}`)}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
