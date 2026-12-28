import { useTranslation } from "react-i18next";

// 單位是千公里，都從地球中心算起：地球半徑 6,378、同步軌道 42,164、月球 384,400（半徑 1,737）。
// 阿波菲斯 38,011 取自 JPL 的掠過資料（0.00025409 天文單位，2026 年 12 月查詢）
const EARTH_RADIUS = 6.378;
const ORBIT_RADIUS = 42.164;
const MOON_DISTANCE = 384.4;
const MOON_RADIUS = 1.737;
// 放在右下方，方便往下拉出標示的線；只有距離有意義
const APOPHIS = { x: 38.011 * 0.6, y: 38.011 * 0.8 };

const VIEW = { left: -44, width: 434, height: 88 };

function getLeft(x: number) {
  return { left: `${(((x - VIEW.left) / VIEW.width) * 100).toFixed(2)}%` };
}

/** 地球、同步衛星軌道、阿波菲斯與月球的比例圖；文字放在圖外，窄螢幕也不會縮小 */
export function ApophisFigure() {
  const { t } = useTranslation("asteroids");

  return (
    <figure data-md-skip className="text-xs text-muted-foreground sm:text-sm">
      <p
        aria-hidden
        className="border-l border-foreground/50 pb-1 pl-1.5"
        style={{ marginLeft: getLeft(0).left }}
      >
        {t("apophis.labels.orbit")}
      </p>
      <svg
        role="img"
        aria-label={t("apophis.figure")}
        viewBox={`${VIEW.left} -${VIEW.height / 2} ${VIEW.width} ${VIEW.height}`}
        className="block w-full"
      >
        <g className="fill-none stroke-foreground/50 *:[vector-effect:non-scaling-stroke]">
          <path d={`M0 -44V-${ORBIT_RADIUS}`} />
          <path d={`M0 ${EARTH_RADIUS}V44`} />
          <path d={`M${APOPHIS.x} ${APOPHIS.y}V44`} />
        </g>
        <circle
          data-body="orbit"
          r={ORBIT_RADIUS}
          strokeDasharray="3 3"
          className="fill-none stroke-foreground [vector-effect:non-scaling-stroke]"
        />
        <circle data-body="earth" r={EARTH_RADIUS} className="fill-constellation" />
        <circle data-body="moon" cx={MOON_DISTANCE} r={MOON_RADIUS} className="fill-moon" />
        <circle data-body="apophis" cx={APOPHIS.x} cy={APOPHIS.y} r="2.2" className="fill-planet" />
      </svg>
      <div aria-hidden className="relative h-11 sm:h-12">
        <p
          className="absolute top-0 border-l border-foreground/50 pt-1 pl-1.5 font-bold text-foreground"
          style={getLeft(APOPHIS.x)}
        >
          {t("apophis.labels.apophis")}
        </p>
        <p className="absolute top-0 right-0 pt-1">{t("apophis.labels.moon")}</p>
        <p className="absolute top-0 border-l border-foreground/50 pt-6 pl-1.5" style={getLeft(0)}>
          {t("apophis.labels.earth")}
        </p>
      </div>
      <figcaption className="mt-2">{t("apophis.caption")}</figcaption>
    </figure>
  );
}
