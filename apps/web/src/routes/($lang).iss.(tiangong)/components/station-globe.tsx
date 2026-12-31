import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { Play, Square } from "lucide-react";
import { type Ref, type RefObject, useImperativeHandle, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { City } from "@/lib/cities";

import { isLabelCrossed, projectOrbit } from "../globe/orbit-view";
import { useStation } from "../station-context";
import { getGlobeRadius, type GlobeScene, type StationGlobe as Globe } from "../use-station-globe";
import { CityMarker, IssMarker } from "./markers";

// 名稱置中時，中心至少離左右邊緣這麼遠（像素）
const LABEL_MARGIN = 56;

export interface GlobeMarkers {
  place: (scene: GlobeScene) => void;
}

/** 立體地球上的標記、拖曳與播放；地球本身畫在背景的畫布上，出現前先留位置 */
export function StationGlobe({
  ref,
  areaRef,
  globe,
  city,
  className,
}: {
  ref: Ref<GlobeMarkers>;
  areaRef: RefObject<HTMLDivElement | null>;
  globe: Globe;
  city: City;
  className: string;
}) {
  const { t } = useTranslation(["iss", "cities"]);
  const station = useStation();
  const { isLive, isPlaying } = globe;

  return (
    <div
      data-md-skip
      className={cn("flex flex-col print:hidden!", !isLive && "invisible", className)}
    >
      <div ref={areaRef} className="relative grow">
        {isLive && (
          <>
            <Markers
              ref={ref}
              areaRef={areaRef}
              stationName={station.name}
              city={city}
              cityName={t(`cities:${city.id}`)}
            />
            <GlobeStage globe={globe} label={t("now.globe.label")} />
          </>
        )}
      </div>
      <div className="relative mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          onClick={globe.togglePlay}
          className="h-11 min-w-44 gap-2 rounded-sm text-base"
        >
          {isPlaying ? <Square aria-hidden /> : <Play aria-hidden />}
          {t(isPlaying ? "now.globe.stop" : "now.globe.play")}
        </Button>
      </div>
      <p className="relative mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("now.globe.caption")}
      </p>
    </div>
  );
}

function GlobeStage({ globe, label }: { globe: Globe; label: string }) {
  const { t } = useTranslation("iss");
  // 正中央的地面剛好跟著指標移動
  const handlers = useTurnDrag(
    globe.turn,
    ({ clientWidth: width, clientHeight: height }) => 1 / getGlobeRadius({ width, height }),
  );
  const stageRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <div
        ref={stageRef}
        {...handlers}
        role="application"
        aria-label={label}
        tabIndex={0}
        className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
      />
      {globe.isTurned && (
        <Button
          variant="outline"
          onClick={() => {
            globe.returnToStation();
            // 按鈕會消失，焦點交給地球
            stageRef.current!.focus({ preventScroll: true });
          }}
          className="absolute bottom-0 left-1/2 h-11 -translate-x-1/2 rounded-sm bg-background text-base"
        >
          {t("now.globe.return")}
        </Button>
      )}
    </>
  );
}

/** 每一格只改標記的位置，不經過 React，轉動才會順暢 */
function Markers({
  ref,
  areaRef,
  stationName,
  city,
  cityName,
}: {
  ref: Ref<GlobeMarkers>;
  areaRef: RefObject<HTMLDivElement | null>;
  stationName: string;
  city: City;
  cityName: string;
}) {
  const stationRef = useRef<SVGGElement>(null);
  const cityRef = useRef<SVGGElement>(null);
  const stemRef = useRef<SVGLineElement>(null);

  useImperativeHandle(ref, () => ({
    place({ center, position, frame }) {
      const { clientWidth, clientHeight } = areaRef.current!;
      // 地球的中心在這一塊的哪裡；高度上一定置中
      const middle = { x: Math.max(clientWidth / 2, frame.radius * 1.12), y: clientHeight / 2 };
      const toArea = ({ x, y }: { x: number; y: number }) => ({
        x: middle.x + x * frame.radius,
        y: middle.y - y * frame.radius,
      });
      const put = (
        group: SVGGElement,
        { x, y }: { x: number; y: number },
        isHidden: boolean,
        labelY: number,
      ) => {
        group.style.visibility = isHidden ? "hidden" : "";
        group.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        const labelX = Math.min(clientWidth - LABEL_MARGIN, Math.max(LABEL_MARGIN, x)) - x;
        const label = group.querySelector("text")!;
        label.setAttribute("x", labelX.toFixed(1));
        label.setAttribute("y", String(labelY));
      };

      const orbit = projectOrbit(position, position.altitudeKm, center);
      const ground = projectOrbit(position, 0, center);
      const cityPoint = projectOrbit(city, 0, center);
      const [from, to, cityAt] = [ground, orbit, cityPoint].map(toArea);
      const isCrossed = !cityPoint.isHidden && isLabelCrossed(to, cityAt);
      put(stationRef.current!, to, orbit.isHidden, isCrossed ? 28 : -18);
      put(cityRef.current!, cityAt, cityPoint.isHidden, isCrossed ? -14 : 24);

      const stem = stemRef.current!;
      stem.style.visibility = ground.isHidden || orbit.isHidden ? "hidden" : "";
      for (const [name, value] of Object.entries({ x1: from.x, y1: from.y, x2: to.x, y2: to.y })) {
        stem.setAttribute(name, value.toFixed(1));
      }
    },
  }));

  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full overflow-visible text-sm font-bold"
    >
      <line ref={stemRef} className="stroke-foreground/70" />
      <g
        textAnchor="middle"
        strokeWidth="4"
        strokeLinejoin="round"
        className="fill-foreground stroke-background/80 [&_text]:[paint-order:stroke]"
      >
        <g ref={cityRef} data-testid="globe-city">
          <CityMarker className="scale-55" />
          <text>{cityName}</text>
        </g>
        <g ref={stationRef} data-testid="globe-station">
          <IssMarker className="scale-60" />
          <text>{stationName}</text>
        </g>
      </g>
    </svg>
  );
}
