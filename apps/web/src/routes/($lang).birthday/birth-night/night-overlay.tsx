import { useTranslation } from "react-i18next";

import { LunarMaria } from "@/components/lunar-maria";
import { MoonDisc } from "@/components/moon-disc";
import type { BirthdayStarId } from "@/lib/astronomy/birthday-stars";
import {
  getBodyPosition,
  getMoonLight,
  getPlanetMagnitude,
  getStarPosition,
  PLANETS,
} from "@/lib/astronomy/sky-frame";
import type { SkyDirection } from "@/lib/astronomy/sky-geometry";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import { placeDirection, type ViewDirection } from "@/lib/live-sky/view-direction";

import type { BirthNight } from "./birth-night.server";
import {
  dropOverlaps,
  FOCAL,
  getFaintest,
  getHills,
  getHorizon,
  getNightLevel,
  getPlaneAngle,
  type HighlightId,
  LINE_HEIGHT,
  MOON_SIZE,
  type NamePoint,
  type PlacedText,
  round,
} from "./night-scene";
import { useHighlightName } from "./use-highlight-name";

// 接近肉眼看到的顏色；固定用在深色的星空上，不隨主題改變
const PLANET_COLORS: Record<NakedEyePlanet, string> = {
  mercury: "#e3d9cc",
  venus: "#fff8e4",
  mars: "#ff9f6b",
  jupiter: "#ffeccb",
  saturn: "#f4dca0",
};
// 房子在一開始的方向偏右一點，轉頭時留在原地
const HOUSE_OFFSET = 15;

interface Body {
  id: HighlightId;
  position: SkyDirection;
  // 名稱離中心多遠
  reach: number;
  opacity: number;
}

interface Label extends PlacedText {
  id: string;
  kind: "body" | NamePoint["kind"];
  opacity: number;
}

// 黃道的北極（J2000 赤道座標，度）；月球的自轉軸和它只差 1.5 度
const ECLIPTIC_POLE = [270, 66.56] as const;

const at = (x: number, y: number) => ({
  left: `calc(50% + ${round(x)}cqmin)`,
  top: `calc(50% + ${round(y)}cqmin)`,
});

/** 疊在星空上的月亮、行星、生日星、名稱與地面；靜態與即時的畫面共用 */
export function NightOverlay({
  night,
  starId,
  time,
  view,
  names,
  isStill = false,
}: {
  night: BirthNight;
  starId: BirthdayStarId;
  time: number;
  view: ViewDirection;
  names: NamePoint[];
  isStill?: boolean;
}) {
  const { t } = useTranslation("sky");
  const getName = useHighlightName(starId);
  const { frame, star, highlights } = night;
  const sun = getBodyPosition(frame, "sun", time);
  const moonPosition = getBodyPosition(frame, "moon", time);
  const { phaseAngle, illumination } = getMoonLight(frame, time);
  // 靜態畫面與星圖相同，不論天色都畫出星星與名稱
  const level = isStill ? 1 : round(getNightLevel(sun.altitude));
  const faintest = getFaintest(sun.altitude);
  // 天色夠暗才看得到，和恆星相同
  const getOpacity = (magnitude: number) =>
    round(Math.max(0, Math.min(1, faintest - magnitude + 0.5)));

  const bodies: Body[] = [
    // 說明寫看不到生日星時就不圈
    ...(highlights.some(({ id }) => id === "star")
      ? [
          {
            id: "star" as const,
            position: getStarPosition(frame, star.ra, star.dec, time),
            reach: 2.4,
            opacity: isStill ? 1 : getOpacity(star.magnitude),
          },
        ]
      : []),
    { id: "moon", position: moonPosition, reach: MOON_SIZE / 2, opacity: 1 },
    ...PLANETS.map((id) => ({
      id,
      position: getBodyPosition(frame, id, time),
      reach: 1,
      opacity: getOpacity(getPlanetMagnitude(frame, id, time)),
    })),
  ];
  const shown = bodies.flatMap((body) => {
    const point = body.position.altitude > 0 && placeDirection(view, body.position, FOCAL);
    return point && body.opacity > 0 ? [{ ...body, ...point }] : [];
  });
  const labels = dropOverlaps<Label>([
    ...shown.map(({ id, x, y, reach, opacity }) => ({
      id,
      kind: "body" as const,
      text: getName(id),
      x,
      y: y + reach + 1,
      otherY: y - reach - 1 - LINE_HEIGHT,
      opacity,
    })),
    ...names
      .filter(({ id }) => id !== starId)
      .map(({ id, kind, x, y }) => ({
        id,
        kind,
        // 名稱的鍵來自同一份恆星資料
        text: t(`${kind === "star" ? "stars" : "constellations"}.${id}` as "moon"),
        x,
        y: y + (kind === "star" ? 1.4 : -2),
        opacity: level,
      })),
  ]).filter(({ opacity }) => opacity > 0);

  const moon = shown.find(({ id }) => id === "moon");
  const tilt = getPlaneAngle(view, moonPosition, sun) ?? 0;
  const north = getPlaneAngle(view, moonPosition, getStarPosition(frame, ...ECLIPTIC_POLE, time));
  const house = placeDirection(
    view,
    { azimuth: night.view.azimuth + HOUSE_OFFSET, altitude: 0 },
    FOCAL,
  );

  return (
    <div aria-hidden className="absolute inset-0">
      {moon && (
        <>
          {/* 月光暈開 */}
          <span
            style={{
              ...at(moon.x, moon.y),
              opacity: round(
                (0.15 + 0.5 * illumination * level) * Math.min(1, moonPosition.altitude / 4),
              ),
            }}
            className="absolute size-[46cqmin] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(210_222_255/0.5),rgb(170_195_255/0.14)_38%,transparent)]"
          />
          <span
            style={{ ...at(moon.x, moon.y), width: `${round(MOON_SIZE)}cqmin` }}
            className="absolute -translate-1/2 *:block"
          >
            {/* 圖上盈月亮在右、虧月亮在左，轉到亮面朝向太陽 */}
            <span style={{ rotate: `${round(tilt + (phaseAngle < 180 ? 0 : 180))}deg` }}>
              <MoonDisc phaseAngle={phaseAngle} className="w-full" />
            </span>
            {/* 月海另外轉到月球的北方，不跟著亮面轉 */}
            <svg
              viewBox="-1.02 -1.02 2.04 2.04"
              style={{ rotate: `${round((north ?? -90) + 90)}deg` }}
              className="absolute inset-0 size-full"
            >
              <LunarMaria className="fill-foreground opacity-22 dark:fill-sky dark:opacity-24" />
            </svg>
          </span>
        </>
      )}
      {shown.map(({ id, x, y, opacity }) => {
        if (id === "moon") return null;
        if (id === "star") {
          return (
            <span
              key={id}
              style={{ ...at(x, y), opacity }}
              className="absolute size-[4.8cqmin] -translate-1/2 rounded-full border-2 border-planet"
            />
          );
        }
        const size = Math.max(1, 1.7 - 0.25 * getPlanetMagnitude(frame, id, time));
        return (
          <span
            key={id}
            style={{
              ...at(x, y),
              opacity,
              width: `${round(size * 3)}cqmin`,
              background: `radial-gradient(closest-side, #fff 14%, ${PLANET_COLORS[id]} 26%, color-mix(in srgb, ${PLANET_COLORS[id]} 22%, transparent) 40%, transparent)`,
            }}
            className="absolute aspect-square -translate-1/2 rounded-full"
          />
        );
      })}
      <svg viewBox="-50 -50 100 100" className="absolute inset-0 size-full overflow-visible">
        <path d={getHills(view)} className="fill-background" />
        {house && (
          <g transform={`translate(${round(house.x)} ${round(getHorizon(view) - 2.6)})`}>
            <path
              d="M-3.4 3V-2.6l-.7.5-.5-.7L0-6.2l1.5 1.1V-6.4h1v2l2.1 1.6-.5.7-.7-.5V3zM6.6 3V-1.5C4.2-1.7 4-4.6 5.6-5.4 5.4-7.9 9-8.2 9.1-5.6 11-4.9 10.5-1.6 7.9-1.5V3z"
              className="fill-background"
            />
            {/* 亮著燈的窗戶 */}
            <path d="M-1.9-1.7h1.6V0h-1.6z" className="fill-moon" />
          </g>
        )}
      </svg>
      {/* 名稱在地面之前，靠近地平線時才不會被擋住 */}
      {labels.map(({ id, kind, text, x, y, opacity }) => (
        <span
          key={`${kind}-${id}`}
          style={{ ...at(x, y), opacity }}
          data-kind={kind}
          className="absolute -translate-x-1/2 text-sm whitespace-nowrap text-foreground/75 [text-shadow:0_0_4px_var(--background),0_0_4px_var(--background)] data-[kind=body]:font-bold data-[kind=body]:text-foreground data-[kind=constellation]:tracking-wider data-[kind=constellation]:text-foreground/60"
        >
          {text}
        </span>
      ))}
    </div>
  );
}
