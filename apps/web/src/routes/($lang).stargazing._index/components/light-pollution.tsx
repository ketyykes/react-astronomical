import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";

import { LEVELS } from "../light-levels";
import type { LiveCitySkyProps } from "../live-city-sky/live-city-sky";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveCitySky = lazy<ComponentType<LiveCitySkyProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-city-sky/live-city-sky").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 12%)",
};

/** 同一片天空在市區、市郊、小鎮與深山的樣子；特效開啟時由市區播到深山，否則是並排的四張圖 */
export function LightPollution() {
  const { t } = useTranslation("light-pollution");
  const { locale } = useLocale();
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  const [city, , , mountain] = LEVELS.map(({ stars }) => stars.toLocaleString(locale));

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="light-title" className="group/light">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="light-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">
            {t("answer", { city, mountain })}
          </p>
        </div>
        <div
          data-md-skip
          style={MASK}
          className="relative left-1/2 mt-2 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160 print:hidden"
        >
          <div aria-hidden className="absolute inset-0 grid grid-cols-4 gap-px">
            {LEVELS.map(({ id }) => (
              <div key={id} className="relative">
                {/* 特效開啟時的同一個畫面，取銀河附近的一段 */}
                <img
                  src={`/stargazing/light-${id}.webp`}
                  alt=""
                  width={720}
                  height={960}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover"
                />
                <span className="absolute inset-x-0 bottom-[4%] text-center text-[min(1rem,4vw)] font-bold lg:text-lg">
                  {t(`levels.${id}.name`)}
                </span>
              </div>
            ))}
          </div>
          {effects === "on" && (
            <Suspense>
              <LiveCitySky controlsRef={controlsRef} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並預留控制項的高度，換過去時版面不動 */}
        <div
          data-md-skip
          className="mt-2 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1] print:hidden"
        >
          <p className="group-has-[canvas]/light:invisible">{t("still")}</p>
          <div
            ref={controlsRef}
            className="min-h-72 not-effects:hidden group-has-data-unavailable/light:hidden max-[22.5rem]:min-h-76 sm:min-h-38"
          />
        </div>
        <dl className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {LEVELS.map(({ id, faintest, stars }) => (
            <div key={id} className="border-t pt-3">
              <dt className="text-lg font-bold">{t(`levels.${id}.name`)}</dt>
              <dd className="mt-1 font-medium">
                {t("stars", { stars: stars.toLocaleString(locale) })}
              </dd>
              <dd className="mt-1 leading-relaxed text-pretty">{t(`levels.${id}.milkyWay`)}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">{t("faintest", { faintest })}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey="note"
            components={{
              bortle: <SourceLink href="https://en.wikipedia.org/wiki/Bortle_scale" />,
              nasa: <SourceLink href="https://svs.gsfc.nasa.gov/4851/" />,
              catalog: <SourceLink href="https://github.com/ofrohn/d3-celestial" />,
            }}
          />
        </p>
      </section>
    </DeepSpace>
  );
}
