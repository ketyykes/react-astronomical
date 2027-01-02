import { type ComponentType, lazy, type ReactNode, Suspense, useRef } from "react";
import { useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import type { LandingMission } from "@/lib/landings/landing-page.server";

import type { LiveStandProps } from "../stand-there/live-stand";
import { StandControls } from "../stand-there/stand-controls";
import {
  getBrightSide,
  getStandView,
  getTime,
  type LunarDay,
  type StandView,
} from "../stand-there/stand-scene";
import { StandText } from "../stand-there/stand-text";
import { useStandText } from "../stand-there/use-stand-text";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態的圖，也收起替控制項預留的高度
const LiveStand = lazy<ComponentType<LiveStandProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../stand-there/live-stand").catch(() => ({
    default: () => <span hidden data-unavailable />,
  }));
});

const isOnFarSide = ({ longitude }: LandingMission) => Math.abs(longitude) > 90;
// 預留高度用：地平線下、天上與接近頭頂，說法不同
const EVERY_LOOK = [-1, 70, 85].map((altitude) => ({ azimuth: 225, altitude }));

/** 從所選任務的登陸地點看到的天空；特效開啟時是立體的月面，否則是示意的圖 */
export function StandThere({
  site,
  missions,
  day,
}: {
  site: LandingMission;
  missions: LandingMission[];
  day: LunarDay;
}) {
  const { t } = useTranslation("moon-landings");
  const { locale } = useLocale();
  const getText = useStandText();
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  const view = getStandView(day, site, 0);
  const isFar = isOnFarSide(site);
  const hasEarth = !isFar && view.earth.altitude > 0;
  const farSites = missions.filter(isOnFarSide);

  /** 每個地點、每個時刻的說法疊在一起，由瀏覽器取最高的 */
  function getEveryText() {
    // 寫出來最長的日期：英文是九月，中文是兩位數的月份
    const date = new Date(Date.UTC(2027, locale === "en" ? 8 : 11, 28));
    const texts = EVERY_LOOK.map((look) =>
      getText({ ...view, earth: look, sun: look, lit: 1 }, date, false),
    );
    return {
      time: texts[0].time,
      places: texts[0].places.map((_, index) => texts.flatMap(({ places }) => places[index])),
    };
  }

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="stand-title" className="group/stand">
        {/* 換任務時下方的清單不能跳動，所以用看不見的文字預留最長的高度 */}
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <div className="grid grid-cols-1 text-2xl font-bold text-balance *:[grid-area:1/1] sm:text-3xl">
            <h2 id="stand-title">
              {t(isFar ? "stand.farTitle" : "stand.title", { mission: site.name })}
            </h2>
            {missions.map((mission) => (
              <Spacer key={mission.id}>
                {t(isOnFarSide(mission) ? "stand.farTitle" : "stand.title", {
                  mission: mission.name,
                })}
              </Spacer>
            ))}
          </div>
          <div className="grid max-w-prose grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1]">
            <p>{t(isFar ? "stand.farIntro" : "stand.intro", { mission: site.name })}</p>
            <Spacer>{t("stand.intro")}</Spacer>
            {farSites.map(({ id, name }) => (
              <Spacer key={id}>{t("stand.farIntro", { mission: name })}</Spacer>
            ))}
          </div>
        </div>
        <div
          data-md-skip
          className="relative left-1/2 mt-4 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160 print:hidden"
        >
          {/* 即時畫面淡入之後才收起來 */}
          <StandDrawing view={view} hasEarth={hasEarth} />
          {effects === "on" && (
            <Suspense>
              <LiveStand controlsRef={controlsRef} site={site} day={day} isFar={isFar} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
        <div className="mt-2 grid grid-cols-1 *:[grid-area:1/1]">
          <div className="group-has-[canvas]/stand:invisible print:visible!">
            {hasEarth && <StillNote />}
            <StandText text={getText(view, getTime(day, 0), isFar)} />
          </div>
          <Spacer>
            <StillNote />
            <StandText text={getEveryText()} />
          </Spacer>
          <div
            ref={controlsRef}
            data-md-skip
            className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/stand:hidden *:[grid-area:1/1] print:hidden"
          >
            <Spacer>
              <StandControls days={0} isPlaying={false} isNear={false} time="" />
              <StandText text={getEveryText()} />
            </Spacer>
          </div>
        </div>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("stand.note")}
        </p>
      </section>
    </DeepSpace>
  );
}

/** 只占高度，看不見也唸不到 */
function Spacer({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden inert data-md-skip className="invisible print:hidden">
      {children}
    </div>
  );
}

function StillNote() {
  const { t } = useTranslation("moon-landings");
  return (
    <p data-md-skip className="text-sm text-muted-foreground print:hidden">
      {t("stand.still")}
    </p>
  );
}

const EARTH_RADIUS = 58;
const round = (value: number) => Math.round(value * 10) / 10;

/** 示意的圖：月面、天空與放大的地球，圓缺與亮的一側照現在計算 */
function StandDrawing({ view, hasEarth }: { view: StandView; hasEarth: boolean }) {
  const { t } = useTranslation("moon-landings");
  const { sun, lit } = view;
  // 亮面與暗面的分界是半個橢圓；超過一半時往暗的一側凸
  const bulge = round(EARTH_RADIUS * Math.abs(2 * lit - 1));
  const shade = `M0 ${EARTH_RADIUS}A${EARTH_RADIUS} ${EARTH_RADIUS} 0 0 1 0 ${-EARTH_RADIUS}A${bulge} ${EARTH_RADIUS} 0 0 ${lit > 0.5 ? 0 : 1} 0 ${EARTH_RADIUS}Z`;

  return (
    <svg
      viewBox="-400 -224 800 448"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        hasEarth ? t("stand.drawing", { percent: Math.round(lit * 100) }) : t("stand.emptyDrawing")
      }
      className="absolute inset-0 size-full group-has-[canvas]/stand:invisible group-has-[canvas]/stand:transition-[visibility] group-has-[canvas]/stand:duration-1000"
    >
      <defs>
        <radialGradient id="stand-earth" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#5d93cf" />
          <stop offset="0.8" stopColor="#3a6fb2" />
          <stop offset="1" stopColor="#9cc4ee" />
        </radialGradient>
        <linearGradient id="stand-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sun.altitude > 0 ? "#9a9a98" : "#39414f"} />
          <stop offset="1" stopColor="#0a0c12" />
        </linearGradient>
      </defs>
      {hasEarth && (
        // 圖形以亮側朝右畫，再轉到亮的方向
        <g transform={`translate(0 -60) rotate(${round(getBrightSide(view) - 90)})`}>
          <circle r={EARTH_RADIUS} fill="url(#stand-earth)" />
          <path d={shade} fill="#04060c" fillOpacity="0.9" />
        </g>
      )}
      <path
        d="M-1200 92C-900 70 -700 96 -520 84S-300 60 -210 78S-60 96 40 88S210 58 300 74S470 94 620 82S950 66 1200 90V400H-1200Z"
        fill="url(#stand-ground)"
      />
    </svg>
  );
}
