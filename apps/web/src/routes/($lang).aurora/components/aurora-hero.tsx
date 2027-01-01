import { cn } from "@react-astronomical/ui/lib/utils";
import { type ReactNode, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { AuroraPlace } from "@/lib/aurora/places";
import { getReach, isDim } from "@/lib/aurora/reach";

import { getReachText, joinSentences } from "../aurora-format";
import { useLiveAurora } from "../use-live-aurora";

// 下緣淡入區塊的底色
const MASK = { maskImage: "linear-gradient(to bottom, #000 82%, transparent)" };
// 極光在哪裡，各有一張靜態的圖；很亮時才在天邊的，和天邊的用同一張
const PHOTOS = { overhead: "overhead", near: "near", distant: "near", beyond: "beyond" } as const;

/**
 * 頁首：文字答案，以及從所選地點看到的天空。children 是標題與答案。
 * tonightKp 是這一晚預報的 Kp，沒有預報時為 null；time 是星空的時刻
 */
export function AuroraHero({
  place,
  tonightKp,
  isDark,
  time,
  children,
}: {
  place: AuroraPlace;
  tonightKp: number | null;
  // false 代表這一晚天色都不夠暗
  isDark: boolean;
  time: number;
  children: ReactNode;
}) {
  const { t } = useTranslation(["aurora", "common"]);
  const { locale } = useLocale();
  const startKp = tonightKp ?? 3;
  const [kp, setKp] = useState(startKp);
  const stageRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const { isLive, isUnavailable, direction, turn } = useLiveAurora(stageRef, viewRef, {
    place,
    kp,
    time,
  });
  const handlers = useTurnDrag(turn);

  // 換地點後回到那裡這一晚的 Kp
  const [shownPlace, setShownPlace] = useState(place.id);
  if (shownPlace !== place.id) {
    setShownPlace(place.id);
    setKp(startKp);
  }

  const placeName = t(`places.${place.id}`);
  let kpKey: "kp" | "kpTonight" | "kpExample" = "kp";
  if (kp === tonightKp) kpKey = "kpTonight";
  else if (tonightKp === null && kp === startKp) kpKey = "kpExample";
  const kpText = t(`sky.${kpKey}`, { kp });
  const startReach = getReach(place, startKp);
  const notDark = isDark ? "" : t("sky.notDark");

  return (
    <DeepSpace isLive={isLive} className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr]">
      <div className="relative z-10 space-y-6 lg:pt-4">{children}</div>
      {/* 列印時沒有天空的圖，說明也不印 */}
      <figure className="flex flex-col max-lg:relative print:hidden">
        {/* 手機上只在圖的範圍，文字才好讀；桌機是整個頁首 */}
        <div
          ref={stageRef}
          style={MASK}
          className="pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 lg:-top-8 lg:-bottom-10"
        >
          {/* 提早下載，圖和文字才會同時出現 */}
          <link
            rel="preload"
            as="image"
            href={`/aurora/${PHOTOS[startReach]}-small.webp`}
            media="(width < 40rem)"
            fetchPriority="high"
          />
          <picture>
            <source media="(width < 40rem)" srcSet={`/aurora/${PHOTOS[startReach]}-small.webp`} />
            <img
              src={`/aurora/${PHOTOS[startReach]}.webp`}
              alt=""
              width={1600}
              height={900}
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          </picture>
        </div>
        {/* 寬螢幕的文字在左邊，那裡的天空要暗一點才好讀；位置依內容的寬度，不隨螢幕變寬 */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-8 -bottom-10 left-1/2 hidden w-screen -translate-x-1/2 bg-[linear-gradient(to_right,var(--shade)_calc(50%_-_10rem),transparent_calc(50%_+_7rem))] [--shade:color-mix(in_oklab,var(--background)_88%,transparent)] lg:block"
        />
        <div ref={viewRef} className="relative min-h-80 flex-1 sm:min-h-96">
          {isLive && (
            <div
              {...handlers}
              data-md-skip
              role="application"
              aria-label={t("sky.label", { place: placeName })}
              tabIndex={0}
              className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
            />
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，即時畫面出現時版面不動 */}
        <figcaption className="relative grid bg-background/80 p-4 text-sm leading-relaxed text-pretty *:[grid-area:1/1]">
          <p className={cn("text-muted-foreground", isLive && "invisible")}>
            {joinSentences(
              [
                t(`sky.photo.${startReach}`, {
                  place: placeName,
                  kp: startKp,
                  direction: t(`answer.poleward.${place.latitude > 0 ? "north" : "south"}`),
                }),
                notDark,
              ],
              locale,
            )}
          </p>
          <div
            data-md-skip
            className={cn(
              "tabular-nums",
              !isUnavailable && "not-effects:hidden",
              !isLive && "invisible",
            )}
          >
            <div className="flex justify-between gap-4 text-base">
              <span>{kpText}</span>
              <span className="text-muted-foreground">
                {t("sky.facing", { direction: t(`common:directions.${direction}`) })}
              </span>
            </div>
            <RangeSlider
              min={0}
              max={9}
              value={kp}
              onChange={(event) => setKp(event.currentTarget.valueAsNumber)}
              autoComplete="off"
              aria-label={t("sky.slider")}
              aria-valuetext={kpText}
            />
            {/* 句子長短不同，留好高度，拉動時下面的內容才不會跳 */}
            <p className="min-h-[5lh] sm:min-h-[2lh]">
              {joinSentences(
                [
                  getReachText(t, kp, place),
                  // 已經說太遠看不到，就不必再說很暗
                  isDim(kp) && getReach(place, kp) !== "beyond" ? t("answer.dim") : "",
                ],
                locale,
              )}
            </p>
            <p className="mt-2 text-muted-foreground">
              {joinSentences([t("sky.caption", { place: placeName }), notDark], locale)}
            </p>
          </div>
        </figcaption>
      </figure>
    </DeepSpace>
  );
}
