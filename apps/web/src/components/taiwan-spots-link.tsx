import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import type { City } from "@/lib/cities";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";

/** 選擇台灣的城市時，連到台灣各觀星地點的雲量比較 */
export function TaiwanSpotsLink({ city }: { city: City }) {
  const { t } = useTranslation("common");
  const getCityPath = useCityPath();
  if (city.timeZone !== TAIWAN_TIME_ZONE) return null;

  return (
    <Link
      to={getCityPath("/stargazing/taiwan")}
      className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
    >
      {t("taiwanSpots")}
    </Link>
  );
}
