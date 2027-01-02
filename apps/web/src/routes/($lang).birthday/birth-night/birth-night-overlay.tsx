import { NightOverlay } from "@/components/night-sky/night-overlay";
import type { BirthdayStarId } from "@/lib/astronomy/birthday-stars";
import { FOCAL, getHills, getHorizon, type NamePoint, round } from "@/lib/live-sky/night-scene";
import { placeDirection, type ViewDirection } from "@/lib/live-sky/view-direction";

import type { BirthNight } from "./birth-night.server";
import { useHighlightName } from "./use-highlight-name";

// 房子在一開始的方向偏右一點，轉頭時留在原地
const HOUSE_OFFSET = 15;

/** 疊在出生那晚星空上的天體、名稱與有房子的山丘；靜態與即時的畫面共用 */
export function BirthNightOverlay({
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
  const getName = useHighlightName(starId);
  const house = placeDirection(
    view,
    { azimuth: night.view.azimuth + HOUSE_OFFSET, altitude: 0 },
    FOCAL,
  );
  // 說明寫看不到生日星時就不圈
  const isStarShown = night.highlights.some(({ id }) => id === "star");

  return (
    <NightOverlay
      frame={night.frame}
      time={time}
      view={view}
      names={isStarShown ? names : names.filter(({ id }) => id !== starId)}
      circled={isStarShown ? { ...night.star, id: starId, name: getName("star") } : undefined}
      isAlwaysDark={isStill}
      ground={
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
      }
    />
  );
}
