import { type ComponentType, lazy, Suspense, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { DeepSpace } from "@/components/deep-space";
import { ExperimentLinks } from "@/components/experiment-links";
import { hasEffects, useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { MAX_ZOOM, MIN_ZOOM } from "@/lib/physics/cosmic-scale";
import { formatLength } from "@/lib/physics/cosmic-scale-format";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/scale";

import type { Route } from "./+types/route";
import { ScaleExplorer } from "./components/scale-explorer";
import { ScaleFaq } from "./components/scale-faq";
import { ScaleList } from "./components/scale-list";
import { drawScene } from "./components/scale-scene";
import { ShrunkEarth } from "./components/shrunk-earth";
import type { LiveScaleProps } from "./live-scale/live-scale";
import { useZoom } from "./use-zoom";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持比例圖
const LiveScale = lazy<ComponentType<LiveScaleProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("./live-scale/live-scale").catch(() => ({ default: () => null }));
});

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, scale } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/scale";

  return buildMeta({
    origin,
    path,
    locale,
    title: scale.meta.title,
    description: scale.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.categories.lab, path: "/lab" },
      { name: scale.name, path },
    ]),
  });
}

export default function Scale() {
  const { t } = useTranslation(["scale", "common"]);
  const { locale } = useLocale();
  const figureRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();

  // 縮放時直接更新畫面，不重新渲染
  const zoom = useZoom((position, thumb, target) => {
    const figure = figureRef.current!;
    drawScene(figure, position);
    figure.querySelector("[data-frame]")!.textContent = t("explorer.frame", {
      length: formatLength(t, 10 ** position, locale, 2),
    });
    figure.querySelector<HTMLInputElement>("input[type=range]")!.valueAsNumber = thumb;
    // 途中可能往反方向按，因此依即將到達的位置判斷是不是在兩端
    figure
      .querySelector("[data-smaller]")!
      .setAttribute("aria-disabled", String(target === MIN_ZOOM));
    figure
      .querySelector("[data-larger]")!
      .setAttribute("aria-disabled", String(target === MAX_ZOOM));
  });

  // 切換語系時，直接寫入的文字要重寫
  useEffect(() => zoom.redraw(), [locale]);

  function pickFromList(index: number) {
    zoom.goTo(index);
    figureRef.current!.scrollIntoView({
      behavior: hasEffects() ? "smooth" : "auto",
      block: "nearest",
    });
  }

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-3 lg:pt-8">
        <Breadcrumbs
          parent={{ path: "/lab", name: t("common:nav.categories.lab") }}
          current={t("name")}
        />
        <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr]">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
          <div className="max-w-prose space-y-4 lg:pt-2">
            <p className="text-xl leading-relaxed text-pretty">{t("answer")}</p>
            <p className="leading-relaxed text-pretty text-muted-foreground">{t("intro")}</p>
          </div>
        </div>
      </div>
      <DeepSpace
        placement="middle"
        backdrop={
          effects === "on" && (
            <Suspense>
              <LiveScale chartRef={figureRef} zoom={zoom} />
            </Suspense>
          )
        }
      >
        <ScaleExplorer ref={figureRef} zoom={zoom} />
      </DeepSpace>
      <ShrunkEarth />
      <ScaleList index={zoom.index} onPick={pickFromList} />
      <ScaleFaq />
      <ExperimentLinks current="scale" />
    </div>
  );
}
