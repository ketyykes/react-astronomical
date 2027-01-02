import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { MomentText } from "@/components/moment-text";
import { SourceLink } from "@/components/source-link";
import { Spacer } from "@/components/spacer";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import type { LandingMission } from "@/lib/landings/landing-page.server";

import type { LiveSunsetProps } from "../watch-sunset/live-sunset";
import { SolControls } from "../watch-sunset/sol-controls";
import {
  getSolView,
  getStillHour,
  getSunTimes,
  getTime,
  type Sol,
} from "../watch-sunset/sol-scene";
import { useSolText } from "../watch-sunset/use-sol-text";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態的圖，也收起替控制項預留的高度
const LiveSunset = lazy<ComponentType<LiveSunsetProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../watch-sunset/live-sunset").catch(() => ({
    default: () => <span hidden data-unavailable />,
  }));
});

// 預留高度用：太陽與地球在地平線下、地平線上、天上與接近頭頂，白天與晚上的說法不同
const EVERY_MOMENT = [-20, 0, 40, 85].flatMap((sun) =>
  [-20, 20].map((earth) => ({
    sun: { azimuth: 225, altitude: sun },
    earth: { azimuth: 225, altitude: earth },
  })),
);

/** 從所選任務的登陸地點看日落；特效開啟時是立體的天空與地面，否則是示意的圖 */
export function WatchSunset({
  site,
  missions,
  sol,
}: {
  site: LandingMission;
  missions: LandingMission[];
  sol: Sol;
}) {
  const { t } = useTranslation("mars-landings");
  const { locale } = useLocale();
  const { getMoment, getDay } = useSolText();
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  const times = getSunTimes(sol, site);
  const hour = getStillHour(times);
  const view = getSolView(sol, site, hour);

  /** 每個時刻的說法疊在一起，由瀏覽器取最高的 */
  function getEveryText() {
    // 寫出來最長的日期：英文是九月，中文是兩位數的月份
    const date = new Date(Date.UTC(2027, locale === "en" ? 8 : 11, 28));
    const moments = EVERY_MOMENT.map((looks) => getMoment({ ...view, ...looks }, hour, date));
    return {
      time: moments[0].time,
      places: moments[0].places.map((_, index) => [
        ...new Set(moments.flatMap(({ places }) => places[index])),
      ]),
    };
  }

  return (
    <section aria-labelledby="sunset-title" className="group/sunset">
      {/* 換任務時下方的清單不能跳動，所以用看不見的文字預留最長的高度 */}
      <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
        <div className="grid grid-cols-1 text-2xl font-bold text-balance *:[grid-area:1/1] sm:text-3xl">
          <h2 id="sunset-title">
            {t(times.set === null ? "sunset.skyTitle" : "sunset.title", { mission: site.name })}
          </h2>
          {missions.map(({ id, name }) => (
            <Spacer key={id}>{t("sunset.title", { mission: name })}</Spacer>
          ))}
        </div>
        <p className="max-w-prose leading-relaxed text-pretty">
          <Trans
            t={t}
            i18nKey="sunset.intro"
            components={{
              blue: (
                <SourceLink href="https://science.nasa.gov/photojournal/sunset-in-mars-gale-crater/" />
              ),
              late: (
                <SourceLink href="https://science.nasa.gov/photojournal/a-moment-frozen-in-time/" />
              ),
            }}
          />
        </p>
      </div>
      <div
        data-md-skip
        data-bleed
        className="relative left-1/2 mt-4 h-96 w-screen -translate-x-1/2 overflow-hidden sm:h-120 lg:h-144 print:hidden"
      >
        {/* 即時畫面淡入之後才收起來 */}
        <SunsetDrawing />
        {effects === "on" && (
          <Suspense>
            <LiveSunset controlsRef={controlsRef} site={site} sol={sol} />
          </Suspense>
        )}
      </div>
      {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
      <div className="mt-4 grid grid-cols-1 *:[grid-area:1/1]">
        <div className="group-has-[canvas]/sunset:invisible print:visible!">
          <MomentText text={getMoment(view, hour, getTime(sol, site, hour))} />
        </div>
        <Spacer>
          <MomentText text={getEveryText()} />
        </Spacer>
        <div
          ref={controlsRef}
          data-md-skip
          className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/sunset:hidden *:[grid-area:1/1] print:hidden"
        >
          <Spacer>
            <SolControls
              hour={hour}
              times={{ rise: 6, set: 18, isAlwaysUp: false }}
              isPlaying={false}
              time=""
            />
            <MomentText text={getEveryText()} />
          </Spacer>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 leading-relaxed text-pretty tabular-nums *:[grid-area:1/1]">
        <p>{getDay(times)}</p>
        <Spacer>{getDay({ rise: 6, set: 18, isAlwaysUp: false })}</Spacer>
        <Spacer>{getDay({ rise: null, set: null, isAlwaysUp: true })}</Spacer>
        <Spacer>{getDay({ rise: null, set: null, isAlwaysUp: false })}</Spacer>
      </div>
      <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("sunset.note")}
      </p>
    </section>
  );
}

/** 示意的圖：日落時的天空與地面 */
function SunsetDrawing() {
  const { t } = useTranslation("mars-landings");

  return (
    <svg
      viewBox="-800 -230 1600 460"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={t("sunset.drawing")}
      className="absolute inset-0 size-full group-has-[canvas]/sunset:invisible group-has-[canvas]/sunset:transition-[visibility] group-has-[canvas]/sunset:duration-1000 in-[.night]:brightness-50"
    >
      <defs>
        <linearGradient id="sunset-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a3a2c" />
          <stop offset="0.7" stopColor="#97795a" />
          <stop offset="1" stopColor="#a98a69" />
        </linearGradient>
        <radialGradient id="sunset-glow">
          <stop offset="0" stopColor="#e6f1fb" />
          <stop offset="0.16" stopColor="#b4cde0" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#8fa5b4" stopOpacity="0.4" />
          <stop offset="1" stopColor="#97795a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sunset-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#57402f" />
          <stop offset="1" stopColor="#1d120c" />
        </linearGradient>
      </defs>
      <rect x="-1600" y="-600" width="3200" height="1200" fill="url(#sunset-sky)" />
      <circle cy="92" r="330" fill="url(#sunset-glow)" />
      <circle cy="92" r="7" fill="#ffffff" />
      <path
        d="M-1600 104C-1200 92-900 112-620 102S-300 92-180 100S-40 108 60 103S300 90 440 100S700 110 900 101S1300 94 1600 104V600H-1600Z"
        fill="url(#sunset-ground)"
      />
    </svg>
  );
}
