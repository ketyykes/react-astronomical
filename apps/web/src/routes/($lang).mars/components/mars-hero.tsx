import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { ZoomIn } from "lucide-react";
import { type ReactNode, type RefObject, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useTurnDrag } from "@/hooks/use-turn-drag";

import type { MarsDisc } from "../mars-disc.server";
import { MARS_PLACES } from "../mars-places";
import { type LiveMars, useLiveMars } from "../use-live-mars";

// 上下緣淡入區塊的底色
const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 7%, #000 88%, transparent)",
};

/** 頁首：文字答案、整顆火星，以及可以靠近看的地方。children 是標題與答案 */
export function MarsHero({ disc, children }: { disc: MarsDisc; children: ReactNode }) {
  const { t } = useTranslation("mars");
  const stageRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const mars = useLiveMars(stageRef, discRef, disc);

  return (
    <DeepSpace
      isLive={mars.isLive}
      className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr]"
    >
      <div className="relative z-10 space-y-6 lg:col-start-1 lg:row-start-1 lg:pt-8">
        {children}
        <p className="max-w-prose leading-relaxed text-pretty text-muted-foreground tabular-nums">
          {t("disc.facing", {
            region: t(`disc.regions.${disc.region}`),
            percent: Math.round(disc.litFraction * 100),
          })}
        </p>
      </div>
      <figure className="max-lg:relative lg:col-start-2 lg:row-start-1">
        {/* 手機上只在圖的周圍，文字才好讀；桌機是整個頁首 */}
        <div
          ref={stageRef}
          style={MASK}
          className="pointer-events-none absolute -inset-y-6 left-1/2 w-screen -translate-x-1/2 lg:-top-8 lg:-bottom-10 print:hidden"
        />
        {/* 寬螢幕的文字在左邊，那裡的地面要暗一點才好讀；位置依內容的寬度，不隨螢幕變寬 */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-8 -bottom-10 left-1/2 hidden w-screen -translate-x-1/2 bg-[linear-gradient(to_right,var(--shade)_calc(50%_-_10rem),transparent_calc(50%_+_7rem))] [--shade:color-mix(in_oklab,var(--background)_92%,transparent)] lg:block print:hidden"
        />
        <div className="relative mx-auto w-full max-w-80 sm:max-w-96 lg:max-w-120">
          <div ref={discRef} className="aspect-square">
            <img
              src="/mars.webp"
              alt={t("photo.alt")}
              width={720}
              height={720}
              // 文字答案先出現，不等圖片解碼
              decoding="async"
              className="size-full group-data-live/space:opacity-0 group-data-live/space:transition-opacity group-data-live/space:duration-700 print:opacity-100!"
            />
          </div>
          <MarsStage mars={mars} discRef={discRef} />
        </div>
        <MarsCaption mars={mars} />
      </figure>
      <MarsPlaces mars={mars} discRef={discRef} />
    </DeepSpace>
  );
}

/** 疊在火星上的操作區：拖曳或方向鍵轉動 */
function MarsStage({
  mars,
  discRef,
}: {
  mars: LiveMars;
  discRef: RefObject<HTMLDivElement | null>;
}) {
  const { t } = useTranslation("mars");
  const stageRef = useRef<HTMLDivElement>(null);
  // 正中央的地面剛好跟著指標移動
  const handlers = useTurnDrag(mars.turn, () => 2 / discRef.current!.clientWidth);

  if (!mars.isLive) return null;

  return (
    <div data-md-skip className="print:hidden">
      <div
        ref={stageRef}
        {...handlers}
        role="application"
        aria-label={t(mars.place ? "live.labelNear" : "live.label")}
        tabIndex={0}
        className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
      />
      {(mars.place || mars.isTurned) && (
        <Button
          variant="outline"
          onClick={() => {
            mars.visit(null);
            // 按鈕會消失，焦點交給火星
            stageRef.current!.focus({ preventScroll: true });
          }}
          className="absolute top-2 right-0 h-11 rounded-sm bg-background! text-base"
        >
          {t("live.return")}
        </Button>
      )}
    </div>
  );
}

/** 靜態、整顆與靠近時的說明疊在一起，切換時版面不動 */
function MarsCaption({ mars: { isLive, isUnavailable, place } }: { mars: LiveMars }) {
  const { t } = useTranslation("mars");

  return (
    <figcaption
      className={cn(
        "relative mx-auto mt-3 grid max-w-120 p-2 text-sm leading-relaxed text-pretty text-muted-foreground *:[grid-area:1/1]",
        // 靠近時後面是明亮的地面
        place && "bg-background/80",
      )}
    >
      <p className={cn(isLive && "invisible print:visible")}>
        <Trans
          t={t}
          i18nKey="photo.caption"
          components={{
            usgs: (
              <SourceLink href="https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m" />
            ),
          }}
        />
      </p>
      {(["caption", "captionNear"] as const).map((key) => (
        <p
          key={key}
          data-md-skip
          className={cn(
            "print:hidden",
            !isUnavailable && "not-effects:hidden",
            (!isLive || (key === "captionNear") !== (place !== null)) && "invisible",
          )}
        >
          {t(`live.${key}`)}
        </p>
      ))}
    </figcaption>
  );
}

/** 五個地方的名稱與說明；有即時畫面時，按一下就飛過去 */
function MarsPlaces({
  mars: { isLive, place, visit },
  discRef,
}: {
  mars: LiveMars;
  discRef: RefObject<HTMLDivElement | null>;
}) {
  const { t } = useTranslation("mars");
  const box = "flex size-full flex-col border border-input bg-background/80 p-3 text-left";

  return (
    <ul
      aria-label={t("places.label")}
      className="relative z-10 grid grid-cols-1 gap-y-px sm:grid-cols-5 sm:gap-x-px lg:col-span-2"
    >
      {MARS_PLACES.map((id) => {
        const content = (
          <>
            <span
              className={cn(
                "flex items-center justify-between gap-2 text-base",
                place === id && "font-bold",
              )}
            >
              {t(`places.${id}.name`)}
              {/* 沒有即時畫面時也留著位置，出現時版面不動 */}
              <ZoomIn
                aria-hidden
                className={cn(
                  "size-4 shrink-0 text-muted-foreground print:hidden",
                  !isLive && "invisible",
                )}
              />
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-pretty text-muted-foreground">
              {t(`places.${id}.fact`)}
            </span>
          </>
        );
        return (
          <li key={id} className="not-first:-mt-px sm:not-first:mt-0 sm:not-first:-ml-px">
            {isLive ? (
              <button
                type="button"
                aria-pressed={place === id}
                onClick={() => {
                  visit(place === id ? null : id);
                  // 手機上清單在火星下方，往回捲才看得到
                  discRef.current!.scrollIntoView({ block: "nearest", behavior: "smooth" });
                }}
                className={cn(
                  box,
                  "cursor-pointer outline-ring hover:bg-secondary focus-visible:z-10 focus-visible:outline-2 aria-pressed:border-foreground",
                )}
              >
                {content}
              </button>
            ) : (
              <div className={box}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
