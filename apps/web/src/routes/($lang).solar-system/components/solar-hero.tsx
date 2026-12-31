import { cn } from "@react-astronomical/ui/lib/utils";
import { type ReactNode, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { getPlanetPositions } from "@/lib/astronomy/solar-system";

import { getOrbits } from "../map-scale";
import { getNoon } from "../solar-system-date";
import { useOrrery } from "../use-orrery";
import type { SelectedDay } from "../use-selected-day";
import { useTrueness } from "../use-trueness";
import { DateControls } from "./date-controls";
import { type MapScale, SolarMapFigure, SolarMapNotes } from "./solar-map-figure";

// 上下緣淡入頁面底色
const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 7%, #000 86%, transparent)",
};

/** 頁首：文字答案、太陽系的圖與日期控制。太空是黑的，因此所有主題都用深色 */
export function SolarHero({
  selection,
  children,
}: {
  selection: SelectedDay;
  children: ReactNode;
}) {
  const { t } = useTranslation("solar-system");
  const [scale, setScale] = useState<MapScale>("compressed");
  const { day, position, isPlaying } = selection;
  const stageRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<SVGSVGElement>(null);
  const trueness = useTrueness(scale === "true");
  const year = getNoon(day).getUTCFullYear();
  const orbits = useMemo(() => getOrbits(new Date(Date.UTC(year, 6))), [year]);
  // 環繞時每一格都會重新渲染，日期不變就不必重算
  const positions = useMemo(() => getPlanetPositions(getNoon(position)), [position]);
  const orrery = useOrrery(stageRef, mapRef, { positions, orbits, trueness, isPlaying });

  return (
    <div
      data-bleed
      data-live={orrery.isLive || undefined}
      className="dark group/orrery relative scheme-dark print:scheme-light -mt-8 pt-8 pb-10 text-foreground"
    >
      {/* 比內容寬，超出的部分由外層裁掉 */}
      <div className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 bg-background print:hidden">
        <div ref={stageRef} style={MASK} className="absolute inset-0" />
        {/* 寬螢幕的文字在左邊，那裡的星空要暗一點才好讀 */}
        <div
          aria-hidden
          className="absolute inset-0 hidden bg-linear-to-r from-background/70 from-25% to-transparent to-50% lg:block"
        />
      </div>
      <div className="relative grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr_auto]">
        <div className="space-y-3 lg:pt-8">{children}</div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <SolarMapFigure
            day={day}
            positions={positions}
            orbits={orbits}
            trueness={trueness}
            scale={scale}
            onScaleChange={setScale}
            mapRef={mapRef}
            isPlaying={isPlaying}
            orrery={orrery}
          />
        </div>
        <DateControls selection={selection} />
        <div className="lg:col-start-2 lg:-mt-5">
          <SolarMapNotes scale={scale}>
            <p
              data-md-skip
              className={cn(
                !orrery.isUnavailable && "not-effects:hidden",
                !orrery.isLive && "invisible",
              )}
            >
              {t("orrery.hint")}
            </p>
          </SolarMapNotes>
        </div>
      </div>
    </div>
  );
}
