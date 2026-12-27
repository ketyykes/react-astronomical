import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { KM_PER_AU } from "@/lib/astronomy/constants";
import type { ProbeStatus } from "@/lib/astronomy/probes.server";
import { formatNumber } from "@/lib/format-number";

import { PROBE_MISSIONS } from "./probe-missions";

// 圖的座標以天文單位為單位，太陽在原點
const MAP_RADIUS = 200;
const RINGS = [50, 100, 150];
const NEPTUNE_ORBIT = 30;
// 航海家一號在約 122、二號在約 119 天文單位處越過，實際形狀不是正圓
const HELIOPAUSE = 120;

// 各瀏覽器與伺服器的三角函數末位可能不同，取到小數一位才不會造成 hydration 不一致
function round(value: number): number {
  return Math.round(value * 10) / 10;
}

/** 黃經與日心距離轉為圖上座標；從北方往下看，黃經逆時針增加 */
function getPoint(longitude: number, radius: number) {
  const angle = (longitude * Math.PI) / 180;
  return { x: round(radius * Math.cos(angle)), y: round(-radius * Math.sin(angle)) };
}

export function ProbeMap({ probes }: { probes: ProbeStatus[] }) {
  const { t } = useTranslation("probes");

  return (
    <ContentSection title={t("map.title")} note={t("map.note")}>
      <figure className="@container mx-auto w-full max-w-160">
        <svg
          viewBox="-204 -204 408 408"
          role="img"
          aria-label={t("map.label")}
          className="block w-full"
        >
          <MapFrame />
          {probes.map((probe) => (
            <ProbeMarker key={probe.id} probe={probe} />
          ))}
          {/* 字級以圖的座標為單位，寬度不同時各用一組，確保文字夠大且不重疊 */}
          <MapLabels probes={probes} fontSize={14.5} className="@min-[32.5rem]:hidden" />
          <MapLabels
            probes={probes}
            fontSize={9.5}
            showDistance
            className="hidden @min-[32.5rem]:block"
          />
        </svg>
        <figcaption className="mt-3 text-center text-sm text-balance text-muted-foreground">
          {t("map.legend")}
        </figcaption>
      </figure>
      <DirectionTable probes={probes} />
    </ContentSection>
  );
}

function MapFrame() {
  return (
    <>
      <circle r={MAP_RADIUS} className="fill-sky stroke-foreground" />
      <g className="fill-none stroke-constellation/50">
        {RINGS.map((radius) => (
          <circle key={radius} r={radius} vectorEffect="non-scaling-stroke" />
        ))}
        <circle r={NEPTUNE_ORBIT} vectorEffect="non-scaling-stroke" className="stroke-foreground" />
        <circle
          r={HELIOPAUSE}
          vectorEffect="non-scaling-stroke"
          strokeDasharray="6 5"
          className="stroke-foreground"
        />
        <path d={`M0 0H${MAP_RADIUS}`} vectorEffect="non-scaling-stroke" strokeDasharray="2 4" />
      </g>
      <circle r="5" className="fill-moon" />
    </>
  );
}

function ProbeMarker({ probe: { id, sunDistanceKm, direction } }: { probe: ProbeStatus }) {
  const { x, y } = getPoint(direction.longitude, sunDistanceKm / KM_PER_AU);

  return (
    <>
      <path d={`M0 0L${x} ${y}`} vectorEffect="non-scaling-stroke" className="stroke-planet" />
      <circle
        cx={x}
        cy={y}
        r="4"
        strokeWidth="2"
        className={cn("stroke-planet", PROBE_MISSIONS[id].isActive ? "fill-planet" : "fill-sky")}
      />
    </>
  );
}

function MapLabels({
  probes,
  fontSize,
  showDistance = false,
  className,
}: {
  probes: ProbeStatus[];
  fontSize: number;
  showDistance?: boolean;
  className: string;
}) {
  const { t } = useTranslation("probes");
  const { locale } = useLocale();
  const heliopause = getPoint(205, HELIOPAUSE);

  return (
    // 文字外圍描一圈底色，壓在線上仍看得清楚
    <g
      fontSize={fontSize}
      strokeWidth={fontSize / 3}
      strokeLinejoin="round"
      className={cn("fill-muted-foreground stroke-sky [paint-order:stroke]", className)}
    >
      {/* 斜向排列，避免各圈的文字互相重疊 */}
      {RINGS.map((radius) => (
        <text key={radius} {...getPoint(150, radius)} dy="0.36em" textAnchor="middle">
          {radius} AU
        </text>
      ))}
      <text x={-NEPTUNE_ORBIT - 4} y="0" dy="0.36em" textAnchor="end">
        {t("map.neptune")}
      </text>
      <text {...heliopause} textAnchor="middle">
        {t("map.heliopause")}
        <tspan x={heliopause.x} dy="1.2em">
          {t("map.aboutAu", { au: HELIOPAUSE })}
        </tspan>
      </text>
      <text x={MAP_RADIUS - 8} y={-fontSize * 0.6} textAnchor="end">
        {t("map.equinox")}
      </text>
      <text x="9" y={-fontSize * 0.6} className="fill-foreground">
        {t("map.sun")}
      </text>
      {/* 航海家二號、先鋒十一號與新視野號方向相近但距離不同，名稱都放右側就不會重疊 */}
      {probes.map(({ id, sunDistanceKm, direction }) => {
        const { x, y } = getPoint(direction.longitude, sunDistanceKm / KM_PER_AU);
        return (
          <text key={id} x={x + 9} y={y} dy="0.36em" className="fill-foreground font-bold">
            {t(`probes.${id}`)}
            {showDistance && (
              <tspan dx="0.5em" className="fill-muted-foreground font-normal">
                {formatNumber(sunDistanceKm / KM_PER_AU, locale)} AU
              </tspan>
            )}
          </text>
        );
      })}
    </g>
  );
}

/** 方向圖的等價文字資料 */
function DirectionTable({ probes }: { probes: ProbeStatus[] }) {
  const { t } = useTranslation("probes");
  const { locale } = useLocale();

  return (
    <table aria-label={t("map.table")} className="mt-8 w-full text-left tabular-nums">
      <thead className="text-xs text-muted-foreground sm:text-sm">
        <tr className="border-b border-foreground *:pb-2 *:align-bottom *:font-normal *:not-last:pr-3">
          <th scope="col">{t("map.probe")}</th>
          <th scope="col">{t("map.sunDistance")}</th>
          <th scope="col">{t("map.longitude")}</th>
          <th scope="col">{t("map.latitude")}</th>
        </tr>
      </thead>
      <tbody>
        {probes.map(({ id, sunDistanceKm, direction: { longitude, latitude } }) => (
          <tr
            key={id}
            className="border-b text-sm *:py-3 *:align-baseline *:not-last:pr-3 sm:text-base"
          >
            <th scope="row" className="font-bold whitespace-nowrap">
              {t(`probes.${id}`)}
            </th>
            <td>{formatNumber(sunDistanceKm / KM_PER_AU, locale, 1)}</td>
            <td>{Math.round(longitude) % 360}°</td>
            <td className="whitespace-nowrap">
              {t(latitude < 0 ? "map.south" : "map.north", {
                degrees: Math.round(Math.abs(latitude)),
              })}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
