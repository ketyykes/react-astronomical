import { useTranslation } from "react-i18next";

import type { LandingMission } from "@/lib/landings/landing-page.server";
import type { GlobeBody } from "@/lib/landings/subsolar.server";
import type { GeoPoint } from "@/lib/webgl/globe-view";

import { LandingMarker } from "./landing-marker";

const RADIANS = Math.PI / 180;
// 超出地圖邊緣的度數，夜晚的邊界模糊後，地圖邊緣才不會變亮
const OVERFLOW = 20;
const NIGHT_STEP = 2;

/** 太陽低於地平線的區域，座標是經度與緯度，往下為正 */
function getNightArea(sun: GeoPoint): string {
  // 直射點在赤道時，晨昏線與經線重合，緯度不再是經度的函式；保留極小的傾斜即可沿用同一公式
  const declination = Math.abs(sun.latitude) < 0.1 ? 0.1 : sun.latitude;
  const points: string[] = [];
  for (let longitude = -180 - OVERFLOW; longitude <= 180 + OVERFLOW; longitude += NIGHT_STEP) {
    const hourAngle = (longitude - sun.longitude) * RADIANS;
    const latitude = Math.atan(-Math.cos(hourAngle) / Math.tan(declination * RADIANS)) / RADIANS;
    // 各瀏覽器與伺服器的三角函數末位可能不同，取到小數一位才不會造成 hydration 不一致
    points.push(`${longitude} ${(-latitude).toFixed(1)}`);
  }
  // 太陽在北半球時南極為永夜，反之亦然；沿著該側的地圖邊緣封閉
  const darkEdge = declination > 0 ? 90 + OVERFLOW : -90 - OVERFLOW;
  return `M${points.join("L")}L${180 + OVERFLOW} ${darkEdge}L${-180 - OVERFLOW} ${darkEdge}Z`;
}

/** 等距圓柱投影的平面地圖，由伺服器輸出；球體畫好之前與無法繪製時使用 */
export function FlatMap({
  body,
  missions,
  selectedId,
  isAccent,
  sun,
}: {
  body: GlobeBody;
  missions: LandingMission[];
  selectedId: string;
  isAccent: (mission: LandingMission) => boolean;
  sun: GeoPoint;
}) {
  const { t } = useTranslation("landings");

  return (
    <div className="relative">
      <div className="relative overflow-hidden">
        <img
          src={`/globe/${body}-map.webp`}
          alt={t("map.alt", { body: t(`bodies.${body}`) })}
          width={1024}
          height={512}
          fetchPriority="high"
          className="block h-auto w-full"
        />
        {/* 與球體相同，黑夜的一側保留三成亮度 */}
        <svg
          viewBox="-180 -90 360 180"
          preserveAspectRatio="none"
          aria-hidden
          className="absolute inset-0 size-full overflow-visible fill-black/65 blur-[6px]"
        >
          <path d={getNightArea(sun)} />
        </svg>
      </div>
      <ul data-md-skip aria-label={t("map.markers")}>
        {missions.map((mission) => (
          <LandingMarker
            key={mission.id}
            id={mission.id}
            name={mission.name}
            isAccent={isAccent(mission)}
            isSelected={mission.id === selectedId}
            // 名稱朝地圖中央，才不會超出畫面
            side={mission.longitude > 0 ? "left" : "right"}
            style={{
              left: `${((mission.longitude + 180) / 3.6).toFixed(2)}%`,
              top: `${((90 - mission.latitude) / 1.8).toFixed(2)}%`,
            }}
          />
        ))}
      </ul>
    </div>
  );
}
