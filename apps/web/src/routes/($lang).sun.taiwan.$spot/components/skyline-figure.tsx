import { cn } from "@react-astronomical/ui/lib/utils";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import { SkylineTerrain } from "@/components/skyline-terrain";
import { useLocale } from "@/hooks/use-locale";
import { getDirectionKey } from "@/lib/direction";
import type { FigurePoint } from "@/lib/sun-spots/skyline.server";
import { formatSpotTime } from "@/lib/sun-spots/spot-format";

import type { SpotDetails } from "../spot-details.server";

// 太陽的視半徑 0.27 度，1 度是 10 個單位
const SUN_RADIUS = 2.7;
// 剪影上的線與文字：亮色的剪影是深色，暗色與夜視的比夜空亮
const ON_TERRAIN_STROKE = "stroke-background dark:stroke-foreground";
const ON_TERRAIN_TEXT = "text-background dark:text-foreground";

/** 站在那裡看過去的天際線、太陽出現或消失的位置，以及被山擋住的那一段路徑 */
export function SkylineFigure({ details }: { details: SpotDetails }) {
  const { t } = useTranslation(["sun-spots", "common", "sky"]);
  const { locale } = useLocale();
  const { id, kind, time, azimuth, altitude, flatTime, skyline } = details;
  const { width, height, terrain, suns, hidden, ticks } = skyline;
  const landmarks = [...skyline.landmarks].sort((a, b) => a.x - b.x);
  const place = t(`spots.${id}.place`);

  const toStyle = ({ x, y }: FigurePoint): CSSProperties => ({
    left: `${(x / width) * 100}%`,
    top: `${(y / height) * 100}%`,
  });
  const names = landmarks.map((landmark) => t(`landmarks.${landmark.id}`));
  const label = t("spot.skyline.label", {
    place,
    sun: t(`spot.skyline.${kind}`, {
      time: formatSpotTime(time, locale),
      direction: t(`common:directions.${getDirectionKey(azimuth)}`),
      azimuth: Math.round(azimuth),
      altitude: Math.max(Math.round(altitude), 0),
    }),
    landmarks:
      names.length > 0
        ? t("spot.skyline.landmarks", { names: new Intl.ListFormat(locale).format(names) })
        : "",
  }).trim();
  const captions = [
    t("spot.skyline.caption", { place }),
    ...(hidden ? [t("spot.skyline.hidden")] : []),
    t(kind === "sunrise" ? "spot.skyline.after" : "spot.skyline.before"),
  ];
  // 圖的左右各往哪個正方位去
  const quadrant = Math.floor(azimuth / 90) * 90;

  return (
    <figure className="mx-auto w-full max-w-160 lg:max-w-none">
      <div role="img" aria-label={label} className="text-xs tabular-nums">
        <div className="relative overflow-hidden bg-sky">
          <svg viewBox={`0 0 ${width} ${height}`} className="block w-full">
            <polyline
              points={suns.map(({ x, y }) => `${x},${y}`).join(" ")}
              vectorEffect="non-scaling-stroke"
              className="fill-none stroke-constellation"
            />
            {suns.map(({ x, y, time: sunTime }, index) => (
              // 第一個剛好躲在天際線後面，往上移半個太陽，畫成露出一半的樣子
              <circle
                key={sunTime}
                cx={x}
                cy={index === 0 ? y - SUN_RADIUS : y}
                r={SUN_RADIUS}
                className="fill-moon"
              />
            ))}
            <SkylineTerrain path={terrain} />
            {hidden && (
              <polyline
                points={hidden.map(({ x, y }) => `${x},${y}`).join(" ")}
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
                className={cn("fill-none", ON_TERRAIN_STROKE)}
              />
            )}
            {landmarks.map(({ id: landmarkId, x, y }) => (
              <line
                key={landmarkId}
                x1={x}
                x2={x}
                y1={y + 1}
                y2={y + 4}
                vectorEffect="non-scaling-stroke"
                className={ON_TERRAIN_STROKE}
              />
            ))}
          </svg>
          {suns.map(({ time: sunTime, ...point }, index) => (
            <span
              key={sunTime}
              style={toStyle(point)}
              className={cn(
                "absolute ml-2 -translate-y-1/2 bg-sky px-0.5 leading-tight",
                index === 0 ? "-mt-3 text-sm font-bold sm:-mt-5" : "text-muted-foreground",
              )}
            >
              {formatSpotTime(sunTime, locale)}
            </span>
          ))}
          {landmarks.map(({ id: landmarkId, x, y }) => (
            <span
              key={landmarkId}
              style={toStyle({ x, y: y + 5 })}
              className={cn(
                "absolute whitespace-nowrap",
                ON_TERRAIN_TEXT,
                // 太陽走過的虛線由左下方上來（日落往右下方去），旁邊的山名放到另一側
                getLandmarkAlignment(x / width, details.landmark === landmarkId, kind),
              )}
            >
              {t(`landmarks.${landmarkId}`)}
            </span>
          ))}
          {hidden && (
            <span
              style={toStyle(hidden[0])}
              className={cn(
                "absolute -translate-y-1/2 whitespace-nowrap",
                ON_TERRAIN_TEXT,
                kind === "sunrise" ? "ml-2" : "-ml-2 -translate-x-full",
              )}
            >
              {t("spot.skyline.flat", { time: formatSpotTime(flatTime, locale) })}
            </span>
          )}
        </div>
        <div className="relative mt-1 flex h-5 justify-between text-muted-foreground">
          <span>← {t(`sky:directions.${getDirectionKey(quadrant)}` as "sky:directions.n")}</span>
          <span>
            {t(`sky:directions.${getDirectionKey(quadrant + 90)}` as "sky:directions.n")} →
          </span>
          {ticks
            // 兩端留給方向
            .filter(({ x }) => x > width * 0.2 && x < width * 0.8)
            .map(({ azimuth: tick, x }) => (
              <span
                key={tick}
                style={{ left: `${(x / width) * 100}%` }}
                className="absolute -translate-x-1/2"
              >
                {tick}°
              </span>
            ))}
        </div>
      </div>
      <figcaption className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
        {captions.join(locale === "en" ? " " : "")}
      </figcaption>
    </figure>
  );
}

function getLandmarkAlignment(
  position: number,
  isNearSun: boolean,
  kind: SpotDetails["kind"],
): string {
  if (isNearSun) return kind === "sunrise" ? "ml-1.5" : "-ml-1.5 -translate-x-full";
  if (position < 0.15) return "";
  if (position > 0.85) return "-translate-x-full";
  return "-translate-x-1/2";
}
