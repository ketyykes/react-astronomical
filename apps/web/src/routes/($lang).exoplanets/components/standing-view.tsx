import { type ComponentType, lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";

import { getDisplayName } from "../exoplanet-text";
import { usePlanetSearch } from "../use-selected-planet";
import { StarComparison } from "./star-comparison";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態的比較
const LiveSurface = lazy<ComponentType<{ planet: Exoplanet }>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-surface/live-surface").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent)",
};

// 景色差很多的幾顆：冷的、熱到熔化的、沒有地面的
const PICKS = ["proxima-cen-b", "trappist-1-e", "kepler-186-f", "51-peg-b", "55-cnc-e"];

/** 站在行星上看到的天空；特效開啟時是立體的景色，否則是恆星與太陽的大小比較 */
export function StandingView({
  planet,
  highlights,
}: {
  planet: Exoplanet;
  highlights: Exoplanet[];
}) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();
  const getPlanetSearch = usePlanetSearch();
  const effects = useEffects();

  return (
    <>
      <div
        data-md-skip
        style={MASK}
        className="group/surface relative left-1/2 mt-4 h-112 w-screen -translate-x-1/2 overflow-hidden bg-sky lg:h-160 print:h-auto"
      >
        <div className="absolute inset-0 flex items-center justify-center transition-opacity duration-1000 not-print:group-has-[canvas]/surface:opacity-0 print:static">
          <StarComparison size={planet.starSize} temperature={planet.starTemperature} />
        </div>
        {effects === "on" && (
          <Suspense>
            <LiveSurface planet={planet} />
          </Suspense>
        )}
      </div>
      <nav aria-label={t("standing.picks")} data-md-skip className="mt-4 print:hidden">
        <ul className="flex flex-wrap gap-2">
          {PICKS.map((id) => (
            <li key={id}>
              <Link
                to={{ search: getPlanetSearch(id) }}
                preventScrollReset
                aria-current={planet.id === id ? "true" : undefined}
                className="inline-flex h-11 items-center rounded-sm border border-input bg-background px-4 outline-ring hover:bg-accent focus-visible:outline-2 aria-current:border-foreground aria-current:font-bold"
              >
                {getDisplayName(highlights.find((item) => item.id === id)!.name, locale)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
