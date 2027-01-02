import { type ComponentType, lazy, Suspense, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";
import { getJump, WORLDS, type WorldId } from "@/lib/physics/gravity";

import { JumpControls } from "../live-jump/jump-controls";
import type { LiveJumpProps } from "../live-jump/live-jump";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveJump = lazy<ComponentType<LiveJumpProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-jump/live-jump").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 90%, transparent)",
};
const [MOON, JUPITER] = (["moon", "jupiter"] as const).map((id) =>
  getJump(WORLDS.find((world) => world.id === id)!.ratio),
);

/** 站在各星球上跳一次；特效開啟時是立體的景色，否則是在月球上跳到最高點的圖 */
export function JumpThere() {
  const { t } = useTranslation("gravity");
  const { locale } = useLocale();
  const controlsRef = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<WorldId>("moon");
  const effects = useEffects();
  const format = (value: number) => formatNumber(value, locale, 2);

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="there-title" className="group/there">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="there-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("there.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">
            {t("there.answer", {
              moon: format(MOON.height),
              moonTime: format(MOON.time),
              jupiter: format(JUPITER.height),
              jupiterTime: format(JUPITER.time),
            })}
          </p>
        </div>
        <div
          data-md-skip
          style={MASK}
          className="relative left-1/2 mt-2 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160 print:hidden"
        >
          {/* 特效開啟時的同一個畫面；寬度超過 1920 時會放大 */}
          <img
            src="/gravity/moon.webp"
            alt=""
            width={1920}
            height={640}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          {effects === "on" && (
            <Suspense>
              <LiveJump world={world} onChange={setWorld} controlsRef={controlsRef} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
        <div
          data-md-skip
          className="mt-2 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1] print:hidden"
        >
          <p className="group-has-[canvas]/there:invisible">{t("there.still")}</p>
          <div
            ref={controlsRef}
            className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/there:hidden *:[grid-area:1/1]"
          >
            <div aria-hidden inert className="invisible">
              {/* 兩種語言裡名稱最長的星球 */}
              <JumpControls world="neptune" />
            </div>
          </div>
        </div>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("there.note")}
        </p>
      </section>
    </DeepSpace>
  );
}
