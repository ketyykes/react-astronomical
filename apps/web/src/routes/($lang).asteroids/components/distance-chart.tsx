import { useId } from "react";
import { Trans, useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import {
  type AsteroidApproach,
  getSizeClass,
  hasWideRange,
  LUNAR_DISTANCE_KM,
  type SizeClass,
} from "@/lib/asteroids/asteroid";

import { formatLunar, getMarkId, getRowId } from "../asteroid-format";
import { SizeDot } from "./size-dot";

// 月球距離的倍數；名單只有 10 倍以內的
const MAX_DISTANCE = 10;
const TICKS = [1, 2, 4, 6, 8, 10];
const SIZE_CLASSES: SizeClass[] = [
  "car",
  "bus",
  "airliner",
  "footballField",
  "skyscraper",
  "mountain",
];
// 名稱、圖、倍數三欄；刻度與每一列要對齊
const COLUMNS =
  "grid grid-rows-1 grid-cols-[5.75rem_minmax(0,1fr)_0.75rem] sm:grid-cols-[6.5rem_minmax(0,1fr)_7rem]";

/** 平方根刻度，近處拉開；位置取到小數兩位 */
function getX(km: number): string {
  const fraction = Math.sqrt(Math.min(km / LUNAR_DISTANCE_KM / MAX_DISTANCE, 1));
  return `${Math.round(fraction * 10_000) / 100}%`;
}

const getTickX = (distance: number) => getX(distance * LUNAR_DISTANCE_KM);

/** 以月球距離為尺的距離圖，每顆一列，由近到遠；不需要 JavaScript */
export function DistanceChart({
  approaches,
  activeId,
  onActivate,
}: {
  approaches: AsteroidApproach[];
  activeId: string | null;
  onActivate: (designation: string | null) => void;
}) {
  const { t } = useTranslation("asteroids");
  const titleId = useId();
  const sorted = [...approaches].sort((a, b) => a.distanceKm.nominal - b.distanceKm.nominal);
  const present = new Set(
    approaches.map(({ diameterMeters }) => diameterMeters && getSizeClass(diameterMeters)),
  );

  return (
    <figure
      data-md-skip
      aria-labelledby={titleId}
      className="text-xs text-muted-foreground tabular-nums"
    >
      <figcaption id={titleId}>{t("chart.title")}</figcaption>
      <div className="relative mt-2 border-y border-foreground bg-sky">
        <div aria-hidden className={`${COLUMNS} h-9`}>
          <svg className="col-start-2 h-full w-full overflow-visible">
            <circle cy="50%" r="7" className="fill-constellation" />
            <text x="12" y="50%" dy="0.35em" className="fill-foreground">
              {t("chart.earth")}
            </text>
            <svg x={getTickX(1)} className="overflow-visible">
              <circle cy="50%" r="4" className="fill-moon" />
              <text x="9" y="50%" dy="0.35em" className="fill-foreground">
                {t("chart.moon")}
              </text>
            </svg>
          </svg>
        </div>
        <div aria-hidden className={`${COLUMNS} absolute inset-x-0 top-8 bottom-0`}>
          <svg className="col-start-2 h-full w-full overflow-visible">
            <line y2="100%" className="stroke-constellation" />
            {TICKS.slice(1).map((distance) => (
              <line
                key={distance}
                x1={getTickX(distance)}
                x2={getTickX(distance)}
                y2="100%"
                className="stroke-constellation/30"
              />
            ))}
            <line
              data-moon
              x1={getTickX(1)}
              x2={getTickX(1)}
              y2="100%"
              strokeDasharray="4 3"
              className="stroke-foreground/70"
            />
          </svg>
        </div>
        <ol className="relative">
          {sorted.map((approach) => (
            <li key={approach.designation}>
              <ChartRow
                approach={approach}
                isActive={approach.designation === activeId}
                onActivate={onActivate}
              />
            </li>
          ))}
        </ol>
      </div>
      <div aria-hidden className={COLUMNS}>
        <div className="relative col-start-2 h-6">
          {TICKS.map((distance) => (
            <span
              key={distance}
              className="absolute top-1.5 -translate-x-1/2"
              style={{ left: getTickX(distance) }}
            >
              {distance}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>{t("chart.legend")}</span>
        {SIZE_CLASSES.filter((sizeClass) => present.has(sizeClass)).map((sizeClass) => (
          <span key={sizeClass} className="flex items-center gap-1.5">
            <svg viewBox="-10 -10 20 20" aria-hidden className="size-5">
              <SizeDot sizeClass={sizeClass} />
            </svg>
            {t(`chart.sizes.${sizeClass}`)}
          </span>
        ))}
      </p>
      <p className="mt-2 max-w-prose leading-relaxed text-pretty">{t("chart.caption")}</p>
    </figure>
  );
}

function ChartRow({
  approach: { designation, name, distanceKm, diameterMeters },
  isActive,
  onActivate,
}: {
  approach: AsteroidApproach;
  isActive: boolean;
  onActivate: (designation: string | null) => void;
}) {
  const { t } = useTranslation("asteroids");
  const { locale } = useLocale();
  const isWide = hasWideRange(distanceKm);
  const value = isWide
    ? t("chart.range", {
        min: formatLunar(distanceKm.min, locale),
        max: formatLunar(distanceKm.max, locale),
      })
    : formatLunar(distanceKm.nominal, locale);

  return (
    <a
      id={getMarkId(designation)}
      href={`#${getRowId(designation)}`}
      data-active={isActive || undefined}
      onPointerEnter={() => onActivate(designation)}
      onPointerLeave={() => onActivate(null)}
      onFocus={() => onActivate(designation)}
      onBlur={() => onActivate(null)}
      className={`${COLUMNS} h-7 scroll-mt-20 items-center text-foreground outline-ring target:bg-foreground/10 focus-visible:outline-2 focus-visible:-outline-offset-2 data-active:bg-foreground/10`}
    >
      <span className="truncate pl-2">{name}</span>
      <svg aria-hidden className="h-full w-full overflow-visible">
        {isWide && (
          <line
            x1={getX(distanceKm.min)}
            x2={getX(distanceKm.max)}
            y1="50%"
            y2="50%"
            strokeWidth="1.5"
            className="stroke-planet"
          />
        )}
        {distanceKm.max > MAX_DISTANCE * LUNAR_DISTANCE_KM && (
          <svg x="100%" y="50%" className="overflow-visible">
            <path d="M-4 -4L0 0L-4 4" strokeWidth="1.5" className="fill-none stroke-planet" />
          </svg>
        )}
        <svg data-mark x={getX(distanceKm.nominal)} y="50%" className="overflow-visible">
          <SizeDot sizeClass={diameterMeters && getSizeClass(diameterMeters)} />
        </svg>
      </svg>
      <span className="pr-2 text-right max-sm:sr-only">
        <span className="sr-only">{t("chart.separator")}</span>
        <Trans
          t={t}
          i18nKey="chart.value"
          values={{ value }}
          components={{ unit: <span className="sr-only" /> }}
        />
      </span>
    </a>
  );
}
