import { useId, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { DilationParams } from "@/lib/physics/time-dilation";

import { formatFactor, formatRadius, formatSpeed, getDilationResult } from "../dilation-format";
import { betaScale, radiusScale } from "../slider-scale";
import type { DilationState } from "../use-dilation-params";
import { BlackHole } from "./black-hole";
import { ClockPair } from "./clock-pair";
import { DestinationList } from "./destination-list";
import { ScaleSlider } from "./scale-slider";

const MODES = ["speed", "gravity"] as const satisfies DilationParams["mode"][];
const BETA_TICKS = [0.5, 0.9, 0.99, 0.999, 0.9999, 0.999999];
const RADIUS_TICKS = [1.0001, 1.01, 1.1, 1.5, 3, 10, 100];

/** 時間膨脹計算機：選情境與條件，比較兩邊的時鐘；所有選項都是連結，沒有 JavaScript 也能用 */
export function DilationCalculator({ state }: { state: DilationState }) {
  const { t } = useTranslation("time-dilation");
  const { locale } = useLocale();
  const titleId = useId();
  const { params, urlParams, search, getSearch, change } = state;
  const { mode, beta, trip, radius } = params;
  const { factor, reference, traveler } = getDilationResult(t, params, locale);
  // 剛開啟頁面時不播報，條件寫入網址後才播報；之後就算改回最初的條件也要播報
  const [initialSearch] = useState(search);
  const [hasChanged, setHasChanged] = useState(false);
  if (!hasChanged && search !== initialSearch) {
    setHasChanged(true);
  }

  const slider =
    mode === "speed"
      ? {
          scale: betaScale,
          value: beta,
          valueText: t("units.speed", { speed: formatSpeed(beta, locale) }),
          onChange: (value: number) => change({ beta: value }),
          ticks: BETA_TICKS.map((value) => ({
            value,
            label: formatSpeed(value, locale),
            search: getSearch({ beta: value }),
          })),
        }
      : {
          scale: radiusScale,
          value: radius,
          valueText: t("units.radius", { radius: formatRadius(radius, locale) }),
          onChange: (value: number) => change({ radius: value }),
          ticks: RADIUS_TICKS.map((value) => ({
            value,
            label: formatRadius(value, locale),
            search: getSearch({ radius: value }),
          })),
        };

  return (
    <section aria-labelledby={titleId} className="space-y-8 border-t pt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-4">
        <h2 id={titleId} className="text-2xl font-bold">
          {t("calculator.title")}
        </h2>
        <ul aria-label={t("calculator.mode")} className="flex gap-2 max-sm:w-full">
          {MODES.map((id) => (
            <li key={id} className="max-sm:flex-1">
              <Link
                to={{ search: getSearch({ mode: id }) }}
                preventScrollReset
                aria-current={mode === id ? "true" : undefined}
                className="flex min-h-11 items-center justify-center rounded-sm border px-2 text-center outline-ring sm:px-4 hover:bg-secondary focus-visible:outline-2 aria-[current=true]:border-foreground aria-[current=true]:font-bold"
              >
                {t(`calculator.modes.${id}`)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr]">
        {mode === "speed" ? (
          <DestinationList trip={trip} getSearch={getSearch} />
        ) : (
          <BlackHole radius={radius} />
        )}
        <ClockPair
          key={mode}
          mode={mode}
          factor={factor}
          referenceTime={reference}
          travelerTime={traveler}
        />
      </div>
      <div>
        <dl className="flex justify-between gap-6 tabular-nums">
          {[
            [t(`calculator.slider.${mode}`), slider.valueText],
            [t("calculator.factor"), t("units.factor", { factor: formatFactor(factor, locale) })],
          ].map(([name, value]) => (
            <div key={name} className="last:shrink-0 last:text-right">
              <dt className="text-sm text-muted-foreground">{name}</dt>
              {/* 預留換行的高度，拖曳時滑桿才不會跳動 */}
              <dd className="mt-1 text-xl font-bold max-[22.4rem]:min-h-[2lh] sm:text-2xl max-sm:[&:lang(en)]:min-h-[2lh] max-[22.4rem]:[&:lang(en)]:min-h-[3lh]">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <ScaleSlider
          key={mode}
          label={t(`calculator.slider.${mode}`)}
          ticksLabel={t(`calculator.ticks.${mode}`)}
          {...slider}
        />
        <p role="status" className="sr-only">
          {hasChanged && getDilationResult(t, urlParams, locale).answer}
        </p>
        <div className="mt-4 max-w-prose space-y-3 text-sm leading-relaxed text-pretty text-muted-foreground">
          <p>{t(`calculator.note.${mode}`)}</p>
          {mode === "gravity" && (
            <p>
              <Trans
                t={t}
                i18nKey="calculator.interstellar"
                components={{
                  hour: <SourceLink href="https://en.wikipedia.org/wiki/Time_dilation" />,
                  spin: <SourceLink href="https://arxiv.org/abs/1502.03808" />,
                }}
              />
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
