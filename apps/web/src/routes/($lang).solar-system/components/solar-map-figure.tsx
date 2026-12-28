import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { PlanetPosition } from "@/lib/astronomy/solar-system";
import { formatFullDate } from "@/lib/format-time";

import { getExtremes } from "../format-solar-system";
import { getOrbits } from "../map-scale";
import { getNoon } from "../solar-system-date";
import { SolarMap } from "./solar-map";

const SCALES = ["compressed", "true"] as const;

/** 俯瞰圖、圖說與距離比例的切換 */
export function SolarMapFigure({ day, positions }: { day: number; positions: PlanetPosition[] }) {
  const { t } = useTranslation("solar-system");
  const { locale } = useLocale();
  const [scale, setScale] = useState<(typeof SCALES)[number]>("compressed");
  const date = getNoon(day);
  const year = date.getUTCFullYear();
  const orbits = useMemo(() => getOrbits(new Date(Date.UTC(year, 6))), [year]);

  return (
    <figure className="@container mx-auto w-full max-w-160">
      <SolarMap
        positions={positions}
        orbits={orbits}
        nearest={getExtremes(positions).nearest.id}
        isTrueScale={scale === "true"}
        label={t("map.label", { date: formatFullDate(date, locale, "UTC") })}
      />
      <figcaption className="mt-4 space-y-3 text-sm leading-relaxed text-pretty text-muted-foreground">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 noscript:hidden">
          <span id="map-scale">{t("map.scale")}</span>
          <div role="group" aria-labelledby="map-scale" className="flex text-foreground">
            {SCALES.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={scale === id}
                onClick={() => setScale(id)}
                className="h-11 cursor-pointer border px-4 outline-ring not-first:-ml-px hover:bg-secondary focus-visible:z-10 focus-visible:outline-2 aria-pressed:z-10 aria-pressed:border-foreground aria-pressed:font-bold"
              >
                {t(`map.scales.${id}`)}
              </button>
            ))}
          </div>
        </div>
        <p>{t(`map.notes.${scale}`)}</p>
        <p>
          {t("map.caption")} {t("map.line")}
          <span className="hidden @min-[32.5rem]:inline"> {t("map.ring")}</span>
        </p>
      </figcaption>
    </figure>
  );
}
