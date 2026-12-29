import { cn } from "@react-astronomical/ui/lib/utils";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import { SkylineTerrain } from "@/components/skyline-terrain";
import { useLocale } from "@/hooks/use-locale";
import { getDirectionKey } from "@/lib/direction";
import type { FigurePoint } from "@/lib/sun-spots/skyline.server";
import { formatSpotTime } from "@/lib/sun-spots/spot-format";

import type { SpotDetails } from "../spot-details.server";
import { FIRST_TIME_OFFSET, placeLandmarkNames } from "./landmark-names";

// 太陽的視半徑 0.27 度，1 度是 10 個單位
const SUN_RADIUS = 2.7;
// 剪影上的線與文字：亮色的剪影是深色，暗色與夜視的比夜空亮
const ON_TERRAIN_STROKE = "stroke-background dark:stroke-foreground";
const ON_TERRAIN_TEXT = "text-background dark:text-foreground";
// 山名從山頂的右邊、正下方或左邊開始；大小與位移改變時，landmark-names.ts 也要改
const NAME_CLASSES = {
  start: "ml-1.5",
  middle: "-translate-x-1/2",
  end: "-ml-1.5 -translate-x-full",
};

/** 站在那裡看過去的天際線、太陽出現或消失的位置，以及被山擋住的那一段路徑 */
export function SkylineFigure({ details }: { details: SpotDetails }) {
  const { t } = useTranslation(["sun-spots", "common", "sky"]);
  const { locale } = useLocale();
  const { id, kind, time, azimuth, altitude, flatTime, skyline } = details;
  const { width, height, outline, suns, hidden, ticks } = skyline;
  const place = t(`spots.${id}.place`);
  const times = suns.map((sun) => formatSpotTime(sun.time, locale));
  const flat = t("spot.skyline.flat", { time: formatSpotTime(flatTime, locale) });
  const landmarks = placeLandmarkNames(
    skyline,
    { kind, times, flat },
    skyline.landmarks.map((item) => ({ ...item, name: t(`landmarks.${item.id}`) })),
    details.landmark,
  ).sort((a, b) => a.x - b.x);
  const terrain = outline.map((y, index) => `${(index * width) / (outline.length - 1)} ${y}`);

  const toStyle = ({ x, y }: FigurePoint): CSSProperties => ({
    left: `${(x / width) * 100}%`,
    top: `${(y / height) * 100}%`,
  });
  const names = landmarks.map(({ name }) => name);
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
        <div data-testid="skyline" className="relative overflow-hidden bg-sky">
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
            <SkylineTerrain path={`M0 ${height}L${terrain.join("L")}L${width} ${height}Z`} />
            {hidden && (
              <polyline
                points={hidden.map(({ x, y }) => `${x},${y}`).join(" ")}
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
                className={cn("fill-none", ON_TERRAIN_STROKE)}
              />
            )}
            {landmarks.map(({ id: landmarkId, x, y, nameY }) => (
              <line
                key={landmarkId}
                x1={x}
                x2={x}
                y1={y + 1}
                y2={nameY - 1}
                vectorEffect="non-scaling-stroke"
                className={ON_TERRAIN_STROKE}
              />
            ))}
          </svg>
          {suns.map(({ time: sunTime, x, y }, index) => (
            <span
              key={sunTime}
              style={toStyle({ x, y: index === 0 ? y - FIRST_TIME_OFFSET : y })}
              className={cn(
                "absolute ml-2 -translate-y-1/2 bg-sky px-0.5 leading-tight",
                index === 0 ? "text-sm font-bold" : "text-muted-foreground",
              )}
            >
              {times[index]}
            </span>
          ))}
          {landmarks.map(({ id: landmarkId, name, x, nameY, side }) => (
            <span
              key={landmarkId}
              style={toStyle({ x, y: nameY })}
              className={cn("absolute whitespace-nowrap", ON_TERRAIN_TEXT, NAME_CLASSES[side])}
            >
              {name}
            </span>
          ))}
          {hidden && (
            <span
              style={toStyle(hidden[0])}
              // 寫在平坦的地平線下方，前面是海時才不會有一半落在天空裡
              className={cn(
                "absolute whitespace-nowrap",
                ON_TERRAIN_TEXT,
                kind === "sunrise" ? "ml-2" : "-ml-2 -translate-x-full",
              )}
            >
              {flat}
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
