import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { LiveFigure } from "@/components/live-figure";
import { useAnimationFrame } from "@/hooks/use-animation-frame";

import { createBlackHoleRenderer } from "../black-hole-renderer";
import type { DiskView, OrbitView } from "../orbit-view";

/** 黑洞的即時畫面；旋轉的進度放在這裡，每個畫面更新只需重新算這個元件 */
export function SpinningFigure({
  orbit,
  isSpinning,
  isLive,
  onLiveChange,
  onTurn,
}: {
  orbit: OrbitView;
  isSpinning: boolean;
  isLive: boolean | null;
  onLiveChange: (isLive: boolean) => void;
  onTurn: (yaw: number, pitch: number) => void;
}) {
  const { t } = useTranslation("black-hole");
  const [isVisible, setIsVisible] = useState(true);
  const [time, setTime] = useState(0);
  const view = useMemo<DiskView>(() => ({ ...orbit, time }), [orbit, time]);

  useAnimationFrame(isSpinning && isVisible && isLive === true, (elapsed) => {
    setTime((previous) => previous + elapsed / 1000);
  });

  return (
    <LiveFigure
      view={view}
      createRenderer={createBlackHoleRenderer}
      src="/black-hole.webp"
      alt={t("view.alt")}
      label={t("view.label")}
      caption={t("view.caption")}
      hint={t("view.hint")}
      isLive={isLive}
      onLiveChange={onLiveChange}
      onVisibleChange={setIsVisible}
      onTurn={onTurn}
    />
  );
}
