import { useTranslation } from "react-i18next";

import { QuerySelect } from "@/components/query-select";
import { CITIES, type CityId } from "@/lib/cities";

/** 觀測城市選單；城市只決定時間的頁面用 label 說明，才不會像在篩選；resetParam 是只對目前城市有意義的查詢參數，換城市時清除 */
export function CityPicker({
  cityId,
  resetParam,
  label,
}: {
  cityId: CityId;
  resetParam?: string;
  label?: string;
}) {
  const { t } = useTranslation(["common", "cities"]);

  return (
    <QuerySelect
      name="city"
      value={cityId}
      label={label ?? t("cityPicker.label")}
      resetParam={resetParam}
    >
      {CITIES.map(({ id }) => (
        <option key={id} value={id}>
          {t(`cities:${id}`)}
        </option>
      ))}
    </QuerySelect>
  );
}
