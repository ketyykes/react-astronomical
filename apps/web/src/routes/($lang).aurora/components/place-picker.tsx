import { useTranslation } from "react-i18next";

import { QuerySelect } from "@/components/query-select";
import { AURORA_PLACES, type AuroraPlaceId } from "@/lib/aurora/places";

// 清單已經依國家排在一起
const COUNTRIES = [...new Set(AURORA_PLACES.map(({ country }) => country))];

/** 極光地點的選單，依國家分組；換地點時地圖改為顯示它所在的半球 */
export function PlacePicker({ placeId }: { placeId: AuroraPlaceId }) {
  const { t } = useTranslation("aurora");

  return (
    <QuerySelect name="place" value={placeId} label={t("picker")} resetParam="hemisphere">
      {COUNTRIES.map((country) => (
        <optgroup key={country} label={t(`countries.${country}`)}>
          {AURORA_PLACES.filter((place) => place.country === country).map(({ id }) => (
            <option key={id} value={id}>
              {t(`places.${id}`)}
            </option>
          ))}
        </optgroup>
      ))}
    </QuerySelect>
  );
}
