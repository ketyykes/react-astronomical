import { type CSSProperties, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { NightOverlay } from "@/components/night-sky/night-overlay";
import { StillStars } from "@/components/night-sky/still-stars";
import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import { getBodyPosition, type StarData } from "@/lib/astronomy/sky-frame";
import type { SkySide } from "@/lib/astronomy/sky-view";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";
import {
  FOCAL,
  getFaintest,
  getHills,
  getNames,
  getNightLevel,
  MOON_SCALE,
} from "@/lib/live-sky/night-scene";
import { drawStillSky } from "@/lib/live-sky/still-sky";
import { placeDirection, type ViewDirection } from "@/lib/live-sky/view-direction";

import type { DomeRenderer } from "../look-up/dome-renderer";
import { LookUpControls } from "../look-up/look-up-controls";
import { getBearings, getSideView, getStillSky } from "../look-up/look-up-scene";
import { useHeadTurn } from "../look-up/use-head-turn";
import type { SkyPage } from "../sky-page.server";
import type { SkyTime } from "../use-sky-time";

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 92%, transparent)",
};
// 抬頭超過這個仰角（度）就是看頭頂
const OVERHEAD_ALTITUDE = 75;

const at = ({ x, y }: { x: number; y: number }) => ({
  left: `calc(50% + ${Math.round(x * 100) / 100}cqmin)`,
  top: `calc(50% + ${Math.round(y * 100) / 100}cqmin)`,
});

/** 站在所選城市的地面往一個方向看到的天空；特效開啟時即時繪製並可以轉頭，否則是靜態畫面 */
export function LookUp({
  page,
  time,
  stars,
  skyTime,
  onPrepare,
  hasFailed,
}: {
  page: SkyPage;
  // 畫面上的時刻；恆星資料還沒下載完時是伺服器給的
  time: number;
  stars: StarData | null;
  skyTime: SkyTime;
  // 換方向或時刻前，先下載恆星資料
  onPrepare: () => void;
  // 恆星資料沒有下載成功
  hasFailed: boolean;
}) {
  const { t } = useTranslation(["sky-chart", "common"]);
  const { locale } = useLocale();
  const { city, frame } = page;
  const stageRef = useRef<HTMLDivElement>(null);
  const head = useHeadTurn(page.startView, `${city.id} ${frame.start}`);
  const handlers = useTurnDrag(head.turnBy);
  const drawnRef = useRef("");
  const wanted = [frame.start, skyTime.time, head.view.azimuth, head.view.altitude].join();

  const { isLive } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      onPrepare();
      const [{ createDomeRenderer }, module] = await Promise.all([
        import("../look-up/dome-renderer"),
        import("@/lib/astronomy/star-data.json"),
      ]);
      const data = module.default as unknown as StarData;
      const renderer = await createDomeRenderer(canvas, data.constellationLines, isForced);
      if (renderer) head.raise();
      return renderer;
    },
    isBusy: () => skyTime.isPlaying || head.isTurning || drawnRef.current !== wanted,
    draw(renderer: DomeRenderer) {
      drawnRef.current = wanted;
      renderer.draw(frame, city, time, view);
    },
  });

  useAnimationFrame(isLive && head.isTurning, (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才抬頭
    if (!box || box.bottom < 0 || box.top + box.height / 2 > window.innerHeight) return;
    head.advance(elapsed);
  });

  // 恆星資料還沒下載完時，方向也先不變
  const target = stars ? head.target : page.startView;
  const view = isLive && stars ? head.view : target;
  const still = useMemo(() => {
    if (isLive) return null;
    if (!stars || (time === page.time && view === page.startView)) return page.still;
    return drawStillSky(stars, frame, view, time);
  }, [isLive, stars, page, frame, time, view]);

  const sun = getBodyPosition(frame, "sun", time);
  const level = Math.round(getNightLevel(sun.altitude) * 100) / 100;
  const names = still?.names ?? (stars ? getNames(stars, view, frame, time) : []);
  const dim = { "--sky-light": 0.5 + level / 2 } as CSSProperties;
  const sunPoint = sun.altitude > -0.8 && placeDirection(view, sun, FOCAL);

  function turn(side: SkySide) {
    onPrepare();
    head.turnTo(getSideView(side, head.view), !isLive);
  }

  function getFacing({ azimuth, altitude }: ViewDirection): string {
    if (altitude > OVERHEAD_ALTITUDE) return t("lookUp.facingOverhead");
    return t("lookUp.facing", { direction: t(`common:directions.${getDirectionKey(azimuth)}`) });
  }

  const moment = new Date(time);

  return (
    <DeepSpace placement="middle" className="print:hidden">
      <section data-md-skip aria-labelledby="look-up-title">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="look-up-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("lookUp.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">{t("lookUp.intro")}</p>
        </div>
        {/* @container-size 讓 1cqmin 剛好是圖的一個單位 */}
        <div
          style={MASK}
          className="@container-size relative left-1/2 mt-4 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160"
        >
          {/* 即時畫面由這個天色淡入；夜視時白天的天空太亮，要調暗 */}
          <div
            style={{ background: getStillSky(sun.altitude), ...dim }}
            className="absolute inset-0 in-[.night]:brightness-(--sky-light)"
          />
          {still && (
            <div className="absolute inset-0">
              <StillStars still={still} faintest={getFaintest(sun.altitude)} level={level} />
              {sunPoint && (
                <span
                  style={at(sunPoint)}
                  className="absolute size-[30cqmin] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,#fffbe8_9%,rgb(255_236_180/0.55)_13%,rgb(255_226_170/0.18)_45%,transparent)]"
                />
              )}
            </div>
          )}
          <div
            ref={stageRef}
            style={dim}
            className="absolute inset-0 in-[.night]:brightness-(--sky-light)"
          />
          <NightOverlay
            frame={frame}
            time={time}
            view={view}
            names={names}
            ground={
              <>
                {still && (
                  <svg
                    viewBox="-50 -50 100 100"
                    className="absolute inset-0 size-full overflow-visible"
                  >
                    <path d={getHills(view)} className="fill-background" />
                  </svg>
                )}
                {getBearings(view).map(({ azimuth, x, y }) => (
                  <span
                    key={azimuth}
                    style={at({ x, y })}
                    className="absolute -translate-1/2 text-sm font-bold whitespace-nowrap first-letter:uppercase text-foreground [text-shadow:0_0_4px_var(--background),0_0_4px_var(--background)]"
                  >
                    {azimuth === null
                      ? t("lookUp.sides.overhead")
                      : t(`common:directions.${getDirectionKey(azimuth)}`)}
                  </span>
                ))}
              </>
            }
          />
          {isLive && (
            <div
              {...handlers}
              role="application"
              aria-label={t("lookUp.label")}
              tabIndex={0}
              className="absolute inset-x-0 top-[12%] bottom-0 cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
            />
          )}
        </div>
        {/* 窄畫面各占一行，方向的字數不同時才不會改變高度 */}
        <p className="mt-3 tabular-nums *:block sm:*:inline">
          <span className="text-2xl font-bold whitespace-nowrap">
            {formatDate(moment, locale, city.timeZone, "short")}{" "}
            {formatTime(moment, locale, city.timeZone)}
          </span>{" "}
          <span aria-hidden className="sm:ml-2">
            {getFacing(view)}
          </span>
        </p>
        {/* 轉頭途中不逐一播報經過的方位 */}
        <p aria-live="polite" className="sr-only">
          {getFacing(target)}
        </p>
        <LookUpControls
          frame={frame}
          skyTime={skyTime}
          city={city}
          onPrepare={onPrepare}
          onTurn={turn}
        />
        {hasFailed && (head.hasChosen || skyTime.time !== time) && (
          <p role="alert" className="mt-4 leading-relaxed text-pretty">
            {t("lookUp.failed")}
          </p>
        )}
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("lookUp.note", { scale: MOON_SCALE })}
        </p>
      </section>
    </DeepSpace>
  );
}
