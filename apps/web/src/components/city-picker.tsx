import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";

import { QuerySelect } from "@/components/query-select";
import { rememberCity } from "@/hooks/use-remembered-city";
import { CITIES, type CityId } from "@/lib/cities";

const TAIWAN_TIME_ZONE = "Asia/Taipei";
const CITY_GROUPS = [
  { key: "taiwan", cities: CITIES.filter(({ timeZone }) => timeZone === TAIWAN_TIME_ZONE) },
  { key: "overseas", cities: CITIES.filter(({ timeZone }) => timeZone !== TAIWAN_TIME_ZONE) },
] as const;

/** 觀測城市選單，會記住選擇，替別人設定的頁面用 isRemembered 關閉；城市只決定時間的頁面用 label 說明，才不會像在篩選；resetParam 是只對目前城市有意義的查詢參數，換城市時清除 */
export function CityPicker({
  cityId,
  resetParam,
  label,
  isRemembered = true,
}: {
  cityId: CityId;
  resetParam?: string;
  label?: string;
  isRemembered?: boolean;
}) {
  const { t } = useTranslation(["common", "cities"]);

  const [searchParams] = useSearchParams();
  const requested = searchParams.get("city");

  return (
    <div className="space-y-2">
      <QuerySelect
        name="city"
        value={cityId}
        label={label ?? t("cityPicker.label")}
        resetParam={resetParam}
        onChoose={isRemembered ? rememberCity : undefined}
      >
        {CITY_GROUPS.map(({ key, cities }) => (
          <optgroup key={key} label={t(`cityPicker.${key}`)}>
            {cities.map(({ id }) => (
              <option key={id} value={id}>
                {t(`cities:${id}`)}
              </option>
            ))}
          </optgroup>
        ))}
      </QuerySelect>
      {requested !== null && requested !== cityId && (
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("cityPicker.unknown", { city: t(`cities:${cityId}`) })}
        </p>
      )}
    </div>
  );
}
