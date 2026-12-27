import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";

import { formatRadius } from "../dilation-format";

const VIEW_RADIUS = 100;
const OBSERVER_SIZE = 5;
// 至少看得到最內穩定圓軌道；觀察者更遠時才把整張圖縮小
const MIN_RANGE = 3.6;
// 觀察者與圖的邊緣保留一點距離
const RANGE_MARGIN = 1.12;

/** 依比例畫的黑洞與觀察者，長度單位是史瓦西半徑 */
export function BlackHole({ radius }: { radius: number }) {
  const { t } = useTranslation("time-dilation");
  const { locale } = useLocale();
  const scale = VIEW_RADIUS / Math.max(MIN_RANGE, radius * RANGE_MARGIN);
  const radiusText = formatRadius(radius, locale);

  const legend = [
    { key: "horizon", swatch: <circle r="5" className="fill-black stroke-foreground" /> },
    {
      key: "photonSphere",
      swatch: <path d="M-7 0H7" strokeDasharray="3 2.5" className="stroke-foreground" />,
    },
    { key: "stableOrbit", swatch: <path d="M-7 0H7" className="stroke-foreground" /> },
    { key: "you", swatch: <circle r="5" className="fill-planet" /> },
  ] as const;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[2fr_3fr] items-center gap-4 sm:gap-6">
        <svg
          viewBox={`${-VIEW_RADIUS} ${-VIEW_RADIUS} ${2 * VIEW_RADIUS} ${2 * VIEW_RADIUS}`}
          role="img"
          aria-label={t("blackHole.label", { radius: radiusText })}
          className="block w-full overflow-visible"
        >
          <circle r={VIEW_RADIUS} className="fill-sky" />
          <g className="fill-none stroke-foreground">
            <circle r={3 * scale} vectorEffect="non-scaling-stroke" />
            <circle r={1.5 * scale} strokeDasharray="3 2.5" vectorEffect="non-scaling-stroke" />
            <circle r={scale} vectorEffect="non-scaling-stroke" className="fill-black" />
          </g>
          <circle cx={radius * scale} r={OBSERVER_SIZE} className="fill-planet" />
        </svg>
        <dl className="space-y-2 text-sm">
          {legend.map(({ key, swatch }) => (
            <div key={key} className="flex gap-2">
              <svg aria-hidden viewBox="-8 -8 16 16" className="mt-0.5 size-4 shrink-0">
                {swatch}
              </svg>
              <div>
                <dt className="font-bold">{t(`blackHole.${key}`)}</dt>
                <dd className="text-muted-foreground tabular-nums">
                  {t(`blackHole.${key}Note`, { radius: radiusText })}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("blackHole.scale")}
      </p>
    </div>
  );
}
