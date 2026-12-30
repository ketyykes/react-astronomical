import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { getMoonLitShape } from "@/lib/moon-shape";

import { CRATERS, type CraterId, type SeaId, SEAS } from "../moon-features";

const DEGREE = Math.PI / 180;
const CRATER_RADIUS = 2.6;
const DISC_CLIP_ID = "moon-map-disc";

// 黑影不一定以地名座標為中心，名稱移到顏色深、又不會互相碰到的地方；單位與圖相同，半徑 100
const SEA_SHIFTS: Record<SeaId, [number, number]> = {
  frigoris: [0, 0],
  imbrium: [0, 0],
  serenitatis: [0, 0],
  procellarum: [-3, 38],
  crisium: [-2, 0],
  tranquillitatis: [-6, 2],
  fecunditatis: [-3, 0],
  nectaris: [0, 5],
  nubium: [0, 0],
  humorum: [0, 0],
};

// 名稱在記號的哪一側，1 是右邊；克卜勒坑朝外，才不會碰到旁邊的哥白尼坑
const CRATER_SIDES: Record<CraterId, 1 | -1> = {
  aristarchus: 1,
  copernicus: 1,
  kepler: -1,
  tycho: 1,
};

/** 從地球看到的位置，北方朝上；座標取到小數一位 */
function project({ latitude, longitude }: { latitude: number; longitude: number }) {
  return {
    x: Number((100 * Math.cos(latitude * DEGREE) * Math.sin(longitude * DEGREE)).toFixed(1)),
    y: Number((-100 * Math.sin(latitude * DEGREE)).toFixed(1)),
  };
}

/**
 * 月球正面的影像，標出月海與隕石坑的名稱。sunLongitude 是太陽直射點的月面經度，
 * 沒照到的部分變暗；沒有時整面都亮。flipped 用於南半球，文字保持正立。
 */
export function MoonMap({ sunLongitude, flipped }: { sunLongitude?: number; flipped: boolean }) {
  const { t } = useTranslation("moon");
  const direction = flipped ? -1 : 1;
  const place = ({ x, y }: { x: number; y: number }) => ({ x: x * direction, y: y * direction });

  const seas = (Object.keys(SEAS) as SeaId[]).map((id) => {
    const { x, y } = project(SEAS[id]);
    const [dx, dy] = SEA_SHIFTS[id];
    return { id, ...place({ x: x + dx, y: y + dy }), lines: t(`surface.seas.${id}.lines`) };
  });
  const craters = (Object.keys(CRATERS) as CraterId[]).map((id) => ({
    id,
    ...place(project(CRATERS[id])),
    text: t(`surface.craters.${id}`),
    side: CRATER_SIDES[id] * direction,
  }));

  return (
    <div className="@container relative mx-auto w-full max-w-160">
      <img
        src="/moon-near-side.webp"
        alt=""
        width={720}
        height={720}
        loading="lazy"
        className={cn("block h-auto w-full", flipped && "rotate-180")}
      />
      {/* 與影像對齊，半徑 100 */}
      <svg
        viewBox="-100 -100 200 200"
        role="img"
        aria-label={t("surface.label")}
        className="absolute inset-0 size-full"
      >
        <clipPath id={DISC_CLIP_ID}>
          <circle r="100" />
        </clipPath>
        {sunLongitude !== undefined && (
          <g transform={flipped ? "rotate(180)" : undefined} clipPath={`url(#${DISC_CLIP_ID})`}>
            {/* 受光面的另一半；和登陸地點頁的夜晚相同，保留三成多的亮度，名稱仍對得到地形 */}
            <g className="fill-black/65 blur-[1.5px]">
              <g transform="scale(100)">
                <path {...getMoonLitShape((360 - sunLongitude) % 360)} />
              </g>
            </g>
          </g>
        )}
        {[
          { fontSize: 7, className: "@min-[32.5rem]:hidden" },
          { fontSize: 4.6, className: "hidden @min-[32.5rem]:block" },
        ].map(({ fontSize, className }) => (
          <g key={fontSize} fontSize={fontSize} className={className}>
            {/* 影像不隨主題變色，文字固定用白字黑邊 */}
            <g
              strokeWidth={fontSize / 3.5}
              strokeLinejoin="round"
              className="fill-white stroke-black/80 [paint-order:stroke]"
            >
              {seas.map(({ id, x, y, lines }) => {
                const parts = lines.split("|");
                return (
                  <text key={id} textAnchor="middle" className="font-bold">
                    {parts.map((part, index) => (
                      <tspan
                        key={part}
                        x={x.toFixed(1)}
                        y={(y + (index - (parts.length - 1) / 2) * fontSize * 1.1).toFixed(1)}
                        dy="0.36em"
                      >
                        {part}
                      </tspan>
                    ))}
                  </text>
                );
              })}
              {craters.map(({ id, x, y, text, side }) => (
                <text
                  key={id}
                  x={(x + side * (CRATER_RADIUS + 1.5)).toFixed(1)}
                  y={y}
                  dy="0.36em"
                  textAnchor={side === 1 ? "start" : "end"}
                >
                  {text}
                </text>
              ))}
            </g>
          </g>
        ))}
        {craters.map(({ id, x, y }) => (
          <g key={id} className="fill-none">
            <circle cx={x} cy={y} r={CRATER_RADIUS} strokeWidth="1.6" className="stroke-black/80" />
            <circle cx={x} cy={y} r={CRATER_RADIUS} strokeWidth="0.8" className="stroke-white" />
          </g>
        ))}
      </svg>
    </div>
  );
}
