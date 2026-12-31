import { cn } from "@react-astronomical/ui/lib/utils";
import { type PointerEvent, type RefObject, useId, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";
import {
  getPlanetPositions,
  SOLAR_SYSTEM_PLANETS,
  type SolarSystemPlanetId,
} from "@/lib/astronomy/solar-system";

import { formatDistance, formatLightTime } from "../format-solar-system";
import { getNoon } from "../solar-system-date";
import type { Orrery } from "../use-orrery";

// 按下與放開相距這麼多像素以內是點一下，不是拖曳
const TAP_THRESHOLD = 6;

/** 疊在圖上的操作區：拖曳或方向鍵環繞，點行星靠近看 */
export function OrreryStage({
  orrery,
  mapRef,
}: {
  orrery: Orrery;
  mapRef: RefObject<SVGSVGElement | null>;
}) {
  const { t } = useTranslation("solar-system");
  const handlers = useTurnDrag(orrery.turn);
  // 按下的位置；拖曳過或不是主要按鍵時為 null
  const pressRef = useRef<{ x: number; y: number } | null>(null);

  if (!orrery.isLive) return null;

  function handlePointerUp(event: PointerEvent<HTMLElement>) {
    handlers.onPointerUp();
    if (!event.isPrimary || !pressRef.current) return;
    pressRef.current = null;
    const matrix = mapRef.current!.getScreenCTM()!;
    orrery.tap((event.clientX - matrix.e) / matrix.a, (event.clientY - matrix.f) / matrix.d);
  }

  return (
    <div
      {...handlers}
      onPointerDown={(event) => {
        const isMain = event.isPrimary && event.button === 0;
        pressRef.current = isMain ? { x: event.clientX, y: event.clientY } : null;
        handlers.onPointerDown(event);
      }}
      onPointerMove={(event) => {
        const press = pressRef.current;
        if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > TAP_THRESHOLD) {
          pressRef.current = null;
        }
        handlers.onPointerMove(event);
      }}
      onPointerUp={handlePointerUp}
      role="application"
      aria-label={t("orrery.label")}
      tabIndex={0}
      className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom outline-ring select-none focus-visible:outline-2 active:cursor-grabbing print:hidden"
    />
  );
}

/** 靠近的那顆行星叫什麼、離多遠；與表格同樣以圖上那一天的正午計算 */
export function OrreryCaption({
  focus,
  day,
  isPlaying,
}: {
  focus: SolarSystemPlanetId | null;
  day: number;
  isPlaying: boolean;
}) {
  const { t } = useTranslation("solar-system");
  const { locale } = useLocale();

  function getDetails(id: SolarSystemPlanetId): string {
    const position = getPlanetPositions(getNoon(day)).find((planet) => planet.id === id)!;
    if (id === "earth") {
      const seconds = (position.sunDistanceAu * KM_PER_AU) / SPEED_OF_LIGHT_KM_S;
      return t("orrery.fromSun", {
        distance: formatDistance(t, position.sunDistanceAu, locale),
        time: formatLightTime(t, seconds),
      });
    }
    return t("orrery.fromEarth", {
      distance: formatDistance(t, position.earthDistanceAu, locale),
      time: formatLightTime(t, position.lightTimeSeconds),
    });
  }

  return (
    <div
      // 播放時數字一直變，停下來或換行星時才播報
      aria-live={isPlaying ? "off" : "polite"}
      className="pointer-events-none absolute inset-x-0 bottom-0 text-center text-balance [text-shadow:0_0_0.6em_var(--background),0_0_0.3em_var(--background)] print:hidden"
    >
      {focus && (
        <>
          <p className="text-2xl font-bold">{t(`names.${focus}`)}</p>
          <p className="mt-1 text-sm tabular-nums">{getDetails(focus)}</p>
        </>
      )}
    </div>
  );
}

/** 選擇全景或靠近哪一顆行星；立體畫面出現前先留位置 */
export function OrreryFocusPicker({ orrery }: { orrery: Orrery }) {
  const { t } = useTranslation("solar-system");
  const labelId = useId();

  return (
    <div
      data-md-skip
      className={cn(
        "mt-3 text-sm print:hidden",
        // 畫到一半才發現裝置跑不動時留著位置，下方的內容才不會跳動
        !orrery.isUnavailable && "not-effects:hidden",
        !orrery.isLive && "invisible",
      )}
    >
      <span id={labelId} className="sr-only">
        {t("orrery.focus")}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="grid grid-cols-3 gap-y-px pl-px sm:flex"
      >
        {([null, ...SOLAR_SYSTEM_PLANETS] as const).map((id) => (
          <button
            key={id ?? "all"}
            type="button"
            aria-pressed={orrery.focus === id}
            onClick={() => orrery.changeFocus(id)}
            className="-ml-px h-11 grow cursor-pointer border border-input bg-background px-1 xl:px-2 outline-ring hover:bg-secondary focus-visible:z-10 focus-visible:outline-2 aria-pressed:z-10 aria-pressed:border-foreground aria-pressed:font-bold"
          >
            {id ? t(`names.${id}`) : t("orrery.all")}
          </button>
        ))}
      </div>
    </div>
  );
}
