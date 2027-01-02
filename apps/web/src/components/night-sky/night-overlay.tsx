import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { LunarMaria } from "@/components/lunar-maria";
import { MoonDisc } from "@/components/moon-disc";
import {
  getBodyPosition,
  getMoonLight,
  getPlanetMagnitude,
  getStarPosition,
  PLANETS,
  type SkyFrame,
} from "@/lib/astronomy/sky-frame";
import type { SkyDirection } from "@/lib/astronomy/sky-geometry";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import {
  dropOverlaps,
  FOCAL,
  getFaintest,
  getNightLevel,
  getPlaneAngle,
  LINE_HEIGHT,
  MOON_SIZE,
  type NamePoint,
  type PlacedText,
  round,
} from "@/lib/live-sky/night-scene";
import { placeDirection, type ViewDirection } from "@/lib/live-sky/view-direction";

// 接近肉眼看到的顏色；固定用在深色的星空上，不隨主題改變
const PLANET_COLORS: Record<NakedEyePlanet, string> = {
  mercury: "#e3d9cc",
  venus: "#fff8e4",
  mars: "#ff9f6b",
  jupiter: "#ffeccb",
  saturn: "#f4dca0",
};

/** 圈起來的恆星，J2000 赤道座標（度）；名稱由 name 決定，不再另外標一次 */
export interface CircledStar {
  id: string;
  name: string;
  ra: number;
  dec: number;
  magnitude: number;
}

interface Body {
  id: NakedEyePlanet | "moon" | "star";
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

/** 疊在星空上的月亮、行星、圈起來的恆星、名稱與地面；靜態與即時的畫面共用 */
export function NightOverlay({
  frame,
  time,
  view,
  names,
  circled,
  ground,
  isAlwaysDark = false,
}: {
  frame: SkyFrame;
  time: number;
  view: ViewDirection;
  names: NamePoint[];
  circled?: CircledStar;
  // 畫在天體前面、名稱後面
  ground: ReactNode;
  // 和星圖一樣，不論天色都畫出星星與名稱
  isAlwaysDark?: boolean;
}) {
  const { t } = useTranslation("sky");
  const sun = getBodyPosition(frame, "sun", time);
  const moonPosition = getBodyPosition(frame, "moon", time);
  const { phaseAngle, illumination } = getMoonLight(frame, time);
  const level = isAlwaysDark ? 1 : round(getNightLevel(sun.altitude));
  const faintest = getFaintest(sun.altitude);
  // 天色夠暗才看得到，和恆星相同
  const getOpacity = (magnitude: number) =>
    round(Math.max(0, Math.min(1, faintest - magnitude + 0.5)));

  const bodies: Body[] = [
    ...(circled
      ? [
          {
            id: "star" as const,
            position: getStarPosition(frame, circled.ra, circled.dec, time),
            reach: 2.4,
            opacity: isAlwaysDark ? 1 : getOpacity(circled.magnitude),
          },
        ]
      : []),
    {
      id: "moon",
      position: moonPosition,
      reach: MOON_SIZE / 2,
      // 接近新月時離太陽很近，看不到
      opacity: round(Math.max(0, Math.min(1, (illumination - 0.005) / 0.02))),
    },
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
  function getName(id: Body["id"]): string {
    if (id === "star") return circled!.name;
    return id === "moon" ? t("moon") : t(`planets.${id}`);
  }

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
      .filter(({ id }) => id !== circled?.id)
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

  return (
    <div aria-hidden className="absolute inset-0">
      {moon && (
        <>
          {/* 月光暈開 */}
          <span
            style={{
              ...at(moon.x, moon.y),
              opacity: round(
                moon.opacity *
                  (0.15 + 0.5 * illumination * level) *
                  Math.min(1, moonPosition.altitude / 4),
              ),
            }}
            className="absolute size-[46cqmin] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(210_222_255/0.5),rgb(170_195_255/0.14)_38%,transparent)]"
          />
          {/* 天還亮時，月亮的暗面就是天空的顏色；天黑後才有自己的底色，擋住後面的星星 */}
          <span
            style={{ ...at(moon.x, moon.y), width: `${round(MOON_SIZE)}cqmin`, opacity: level }}
            className="absolute aspect-square -translate-1/2 rounded-full bg-[color-mix(in_oklab,var(--moon)_17%,var(--sky))]"
          />
          <span
            style={{
              ...at(moon.x, moon.y),
              width: `${round(MOON_SIZE)}cqmin`,
              opacity: moon.opacity,
            }}
            className="absolute -translate-1/2 mix-blend-lighten *:block"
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
      {ground}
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
