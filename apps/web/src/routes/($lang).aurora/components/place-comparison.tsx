import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { PlaceClimate } from "@/lib/aurora/climate.server";
import { AURORA_PLACES, type AuroraPlace, type AuroraPlaceId } from "@/lib/aurora/places";
import { getNeededKp } from "@/lib/aurora/reach";

import { formatMonthPart, formatMonths } from "../aurora-format";

export type ClimateSummary = Pick<PlaceClimate, "season" | "best">;

const CELL_CLASS = "py-2 pl-1.5 align-top min-[22.5rem]:pl-3 sm:pl-6";

/** 每個地點最好的月份、看得到的期間、雲量與需要的 Kp；選了地點回到最上面看當地今晚的機會 */
export function PlaceComparison({
  climates,
  placeId,
}: {
  climates: Record<AuroraPlaceId, ClimateSummary>;
  placeId: AuroraPlaceId;
}) {
  const { t } = useTranslation("aurora");
  const title = t("compare.title", { count: AURORA_PLACES.length });

  return (
    <ContentSection title={title} note={t("compare.note")}>
      {/* 字級放大到放不下時，只有表格可以左右捲動；外圍的留白讓連結的外框不會被切掉 */}
      <div className="relative -m-1 overflow-x-auto p-1">
        <table
          aria-label={title}
          className="w-full text-left text-sm text-pretty tabular-nums sm:text-base"
        >
          <thead className="text-sm text-muted-foreground">
            <tr className="border-b border-foreground *:align-bottom *:font-normal">
              <th scope="col" className="py-2">
                {t("compare.place")}
              </th>
              <th scope="col" className={CELL_CLASS}>
                {t("compare.best")} <span className="block">{t("compare.season")}</span>
              </th>
              <th scope="col" className={CELL_CLASS}>
                {t("compare.cloud")}
              </th>
              <th scope="col" className={CELL_CLASS}>
                Kp <span className="max-sm:sr-only sm:block">{t("compare.kp")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {AURORA_PLACES.map((place) => (
              <PlaceRow
                key={place.id}
                place={place}
                climate={climates[place.id]}
                isSelected={place.id === placeId}
              />
            ))}
          </tbody>
        </table>
      </div>
    </ContentSection>
  );
}

function PlaceRow({
  place,
  climate: { season, best },
  isSelected,
}: {
  place: AuroraPlace;
  climate: ClimateSummary;
  isSelected: boolean;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const [searchParams] = useSearchParams();
  const params = new URLSearchParams(searchParams);
  params.set("place", place.id);
  params.delete("hemisphere");

  return (
    <tr className="border-b">
      <th scope="row" className="align-top font-normal">
        <Link
          to={{ search: params.toString() }}
          aria-current={isSelected ? "true" : undefined}
          className="group block py-2 outline-ring focus-visible:outline-2"
        >
          <span className="font-bold underline decoration-border underline-offset-4 group-hover:decoration-current group-aria-[current=true]:decoration-primary group-aria-[current=true]:decoration-2">
            {t(`places.${place.id}`)}
          </span>{" "}
          <span className="block text-sm text-muted-foreground">
            {t(`countries.${place.country}`)}
          </span>
        </Link>
      </th>
      <td className={CELL_CLASS}>
        {formatMonths(t, best.months, locale, "short")}{" "}
        <span className="block text-sm text-muted-foreground">
          {season
            ? t("months.range", {
                start: formatMonthPart(t, season.start, locale, "short"),
                end: formatMonthPart(t, season.end, locale, "short"),
              })
            : t("compare.allYear")}
        </span>
      </td>
      <td className={CELL_CLASS}>{best.cloud}%</td>
      <td className={CELL_CLASS}>
        <span className="whitespace-nowrap">
          {getNeededKp(place, "fair")} / {getNeededKp(place, "good")}
        </span>
      </td>
    </tr>
  );
}
