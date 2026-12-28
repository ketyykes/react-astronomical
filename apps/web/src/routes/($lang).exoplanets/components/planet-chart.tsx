import { cn } from "@react-astronomical/ui/lib/utils";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  useId,
  useState,
} from "react";
import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { SolarSystemPlanetId } from "@/lib/astronomy/solar-system";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";
import { formatNumber } from "@/lib/format-number";

import {
  findNearest,
  findNext,
  getPosition,
  getRadiusFraction,
  getStarlightFraction,
  isDirectionKey,
  LIQUID_WATER_STARLIGHT,
  RADIUS_TICKS,
  SOLAR_SYSTEM,
  STARLIGHT_TICKS,
} from "../chart-scale";
import { formatRadius, formatValue, getDisplayName } from "../exoplanet-text";
import type { LoadStatus } from "../use-all-exoplanets";
import { PlanetMark } from "./planet-marks";
import { PlanetPoints } from "./planet-points";

// 名稱放在記號的哪一側，避免相鄰的行星互相蓋住
const LABEL_SIDES: Record<SolarSystemPlanetId, string> = {
  mercury: "right-full mr-1.5 top-1/2 -translate-y-1/2",
  venus: "right-full mr-1.5 top-1/2 -translate-y-1/2",
  earth: "top-full mt-1 left-1/2 -translate-x-1/2",
  mars: "left-full ml-1.5 top-1/2 -translate-y-1/2",
  jupiter: "bottom-full mb-1 left-1/2 -translate-x-1/2",
  saturn: "top-full mt-1 left-1/2 -translate-x-1/2",
  uranus: "bottom-full mb-1 left-1/2 -translate-x-1/2",
  neptune: "top-full mt-1 left-1/2 -translate-x-1/2",
};

const REFERENCE_PLANETS = ["jupiter", "neptune", "earth"] as const;

// 文字外圍描一圈底色，壓在點上仍看得清楚
const HALO =
  "[text-shadow:0_0_3px_var(--sky),0_0_3px_var(--sky),0_0_3px_var(--sky),0_0_3px_var(--sky)]";

/** 位置取到小數兩位，伺服器與瀏覽器的計算結果才會相同 */
function toPercent(fraction: number): string {
  return `${Math.round(fraction * 10_000) / 100}%`;
}

function getPlanetStyle({ starlight, radius }: Pick<Exoplanet, "starlight" | "radius">) {
  if (starlight === null || radius === null) {
    return undefined;
  }
  const { x, y } = getPosition({ starlight, radius });
  return { left: toPercent(x), top: toPercent(y) } satisfies CSSProperties;
}

/** 星光與大小的對數圖；planets 是 null 時，全部行星還沒載入，只畫出 highlights */
export function PlanetChart({
  planets,
  highlights,
  selected,
  onSelect,
  ref,
}: {
  planets: Exoplanet[] | null;
  highlights: Exoplanet[];
  selected: Exoplanet;
  onSelect: (id: string) => void;
  ref: Ref<HTMLDivElement>;
}) {
  const { t } = useTranslation(["exoplanets", "solar-system"]);
  const { locale } = useLocale();
  const hintId = useId();
  const [hovered, setHovered] = useState<Exoplanet | null>(null);
  const available = planets ?? highlights;
  const selectedStyle = getPlanetStyle(selected);

  function findAtPointer(event: MouseEvent<HTMLElement>) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const point = { x: event.clientX - left, y: event.clientY - top };
    return findNearest(available, point, { width, height });
  }

  function handleClick(event: MouseEvent<HTMLElement>) {
    const planet = findAtPointer(event);
    if (planet) {
      onSelect(planet.id);
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    // 手指點下去就會選取，不需要預覽
    if (event.pointerType === "mouse") {
      setHovered(findAtPointer(event));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!isDirectionKey(event.key) || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    const { width, height } = event.currentTarget.getBoundingClientRect();
    const next = findNext(available, selected, event.key, { width, height });
    if (next) {
      setHovered(null);
      onSelect(next.id);
    }
  }

  return (
    <div ref={ref} data-md-skip className="scroll-my-4 text-xs text-muted-foreground tabular-nums">
      <Readout planet={hovered ?? selected} />
      <p className="mt-3">{t("chart.radius")}</p>
      <div className="mt-1.5 flex">
        <div aria-hidden className="relative w-7 shrink-0 text-right">
          {RADIUS_TICKS.map((value) => (
            <span
              key={value}
              className="absolute right-2 -translate-y-1/2"
              style={{ top: toPercent(getRadiusFraction(value)) }}
            >
              {formatNumber(value, locale, value < 1 ? 1 : 0)}
            </span>
          ))}
        </div>
        <div
          role="application"
          aria-label={t("chart.label")}
          aria-describedby={hintId}
          tabIndex={0}
          onClick={handleClick}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHovered(null)}
          onKeyDown={handleKeyDown}
          className="relative aspect-[5/6] min-w-0 flex-1 cursor-crosshair overflow-hidden border border-foreground bg-sky outline-ring select-none focus-visible:outline-2 focus-visible:outline-offset-2 sm:aspect-[4/3]"
        >
          {/* 畫布在最下層，列印時才不會蓋住直條與橫線 */}
          {planets ? (
            <PlanetPoints planets={planets} />
          ) : (
            highlights.map((planet) => (
              <Marker key={planet.id} style={getPlanetStyle(planet)}>
                <PlanetMark kind={planet.isRadiusEstimated ? "estimated" : "measured"} />
              </Marker>
            ))
          )}
          <WaterBand />
          {REFERENCE_PLANETS.map((id) => (
            <ReferenceLine
              key={id}
              label={t(`chart.sizes.${id}`)}
              radius={SOLAR_SYSTEM.find((planet) => planet.id === id)!.radius}
            />
          ))}
          {SOLAR_SYSTEM.map((planet) => (
            <Marker key={planet.id} style={getPlanetStyle(planet)}>
              <PlanetMark kind="solarSystem" />
              <span
                className={cn(
                  "absolute whitespace-nowrap text-foreground",
                  HALO,
                  LABEL_SIDES[planet.id],
                )}
              >
                {t(`solar-system:names.${planet.id}`)}
              </span>
            </Marker>
          ))}
          <Marker style={hovered ? getPlanetStyle(hovered) : undefined}>
            <PlanetMark kind="selected" className="border-foreground" />
          </Marker>
          <Marker style={selectedStyle}>
            <PlanetMark kind="selected" />
          </Marker>
        </div>
      </div>
      <div aria-hidden className="relative ml-7 h-6">
        {STARLIGHT_TICKS.map((value) => (
          <span
            key={value}
            // 最右邊的刻度在手機上會超出畫面
            className="absolute top-1.5 -translate-x-1/2 max-sm:last:hidden"
            style={{ left: toPercent(getStarlightFraction(value)) }}
          >
            {value.toLocaleString(locale, { maximumSignificantDigits: 1 })}
          </span>
        ))}
      </div>
      <p className="mt-1 ml-7 flex flex-wrap justify-between gap-x-2">
        <span aria-hidden>← {t("chart.hot")}</span>
        <span className="max-sm:order-last max-sm:w-full max-sm:text-center">
          {t("chart.starlight")}
        </span>
        <span aria-hidden>{t("chart.cold")} →</span>
      </p>
      <p id={hintId} className="sr-only">
        {t("chart.hint")}
      </p>
    </div>
  );
}

/** 固定在圖上方的一行，顯示指到或選取的行星，不會擋住點也不會移動版面 */
function Readout({ planet }: { planet: Exoplanet }) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();
  const { name, radius, starlight } = planet;

  return (
    <p className="flex min-h-10 flex-wrap content-end items-baseline gap-x-3 text-sm sm:min-h-5">
      <span className="font-bold text-foreground">{getDisplayName(name, locale)}</span>
      <span>
        {radius === null || starlight === null
          ? t("chart.notCharted")
          : t("chart.readout", {
              radius: formatRadius(t, planet, locale),
              starlight: formatValue(starlight, locale),
            })}
      </span>
    </p>
  );
}

function Marker({ style, children }: { style: CSSProperties | undefined; children: ReactNode }) {
  if (!style) {
    return null;
  }
  return (
    <span
      aria-hidden
      style={style}
      className="pointer-events-none absolute -translate-1/2 leading-none"
    >
      {children}
    </span>
  );
}

function WaterBand() {
  const { t } = useTranslation("exoplanets");
  const [min, max] = LIQUID_WATER_STARLIGHT;
  const left = getStarlightFraction(max);
  const right = getStarlightFraction(min);

  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 border-x border-constellation bg-constellation/25"
      style={{ left: toPercent(left), width: toPercent(right - left) }}
    >
      <span className="absolute top-2 left-1/2 w-28 -translate-x-1/2 text-center text-foreground sm:w-max">
        {t("chart.water")}
      </span>
    </span>
  );
}

function ReferenceLine({ label, radius }: { label: string; radius: number }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 border-t border-constellation/60"
      style={{ top: toPercent(getRadiusFraction(radius)) }}
    >
      <span className={cn("absolute bottom-0.5 left-1.5", HALO)}>{label}</span>
    </span>
  );
}

/** 圖例與說明 */
export function PlanetChartNotes({
  charted,
  estimated,
  total,
  status,
  missingPlanet,
}: {
  charted: number;
  estimated: number;
  total: number;
  status: LoadStatus;
  // 網址指定的行星無法顯示時，改為顯示的行星名稱
  missingPlanet: string | null;
}) {
  const { t } = useTranslation("exoplanets");
  const { locale } = useLocale();

  return (
    <div className="space-y-3 text-sm leading-relaxed text-pretty text-muted-foreground tabular-nums">
      <ul data-md-skip className="flex flex-wrap gap-x-5 gap-y-1">
        {(["measured", "estimated", "solarSystem", "selected"] as const).map((kind) => (
          <li key={kind} className="flex items-center gap-2">
            <PlanetMark kind={kind} />
            {t(`chart.legend.${kind}`)}
          </li>
        ))}
      </ul>
      {/* 預留一行，載入完成後下方的內容才不會移動 */}
      <p data-md-skip role="status" className="min-h-[1lh] noscript:hidden">
        {status === "ready" ? t("chart.hint") : t(`chart.${status}`)}
        {missingPlanet && status !== "loading" && (
          <span className="block text-foreground">
            {t(status === "failed" ? "chart.planetFailed" : "chart.planetNotFound", {
              planet: missingPlanet,
            })}
          </span>
        )}
      </p>
      <noscript className="block">
        <p>{t("chart.noScript")}</p>
      </noscript>
      <p>
        {t("chart.caption", {
          charted: formatNumber(charted, locale),
          estimated: formatNumber(estimated, locale),
          missing: formatNumber(total - charted, locale),
        })}
      </p>
      {/* 說明圖上的位置，Markdown 沒有圖 */}
      <p data-md-skip>
        <Trans
          t={t}
          i18nKey="chart.waterNote"
          components={{ kopparapu: <SourceLink href="https://arxiv.org/abs/1404.5292" /> }}
        />
      </p>
      <p data-md-skip>
        <Trans
          t={t}
          i18nKey="chart.gap"
          components={{
            nasa: <SourceLink href="https://science.nasa.gov/exoplanets/habitable-zone/" />,
          }}
        />
      </p>
    </div>
  );
}
