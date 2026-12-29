import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { PlaceClimate } from "@/lib/aurora/climate.server";
import { AURORA_PLACES, type AuroraPlace, type AuroraPlaceId } from "@/lib/aurora/places";
import { getNeededKp } from "@/lib/aurora/reach";

import { formatMonthPart, formatMonths } from "../aurora-format";

export type ClimateSummary = Pick<PlaceClimate, "season" | "clearest">;

const CELL_CLASS = "py-2 pl-2 align-top max-[22.4rem]:pl-1.5 sm:pl-4";

/** 每個地點看得到的期間、雲最少的月份與需要的 Kp；選了地點回到最上面看當地今晚的機會 */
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
      <table
        aria-label={title}
        className="w-full text-left text-sm text-pretty tabular-nums max-[22.4rem]:text-xs sm:text-base"
      >
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground">
            <th scope="col" className="pb-2 align-bottom font-normal">
              {t("compare.place")}
            </th>
            {(["season", "cloud"] as const).map((column) => (
              <th key={column} scope="col" className="pb-2 pl-2 align-bottom font-normal sm:pl-4">
                {t(`compare.${column}`)}
              </th>
            ))}
            {(["horizon", "overhead"] as const).map((column) => (
              <th
                key={column}
                scope="col"
                className="pb-2 pl-2 text-right align-bottom font-normal sm:pl-4"
              >
                Kp <span className="block whitespace-nowrap">{t(`compare.${column}`)}</span>
              </th>
            ))}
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
    </ContentSection>
  );
}

function PlaceRow({
  place,
  climate: { season, clearest },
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
  const { horizon, overhead } = getNeededKp(place);

  return (
    <tr className="border-b">
      <th scope="row" className="py-2 align-top font-normal">
        <Link
          to={{ search: params.toString() }}
          aria-current={isSelected ? "true" : undefined}
          className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2 aria-current:decoration-primary aria-current:decoration-2"
        >
          {t(`places.${place.id}`)}
        </Link>{" "}
        <span className="block text-xs text-muted-foreground sm:text-sm">
          {t(`countries.${place.country}`)}
        </span>
      </th>
      <td className={CELL_CLASS}>
        {season
          ? t("compare.range", {
              start: formatMonthPart(t, season.start, locale, "short"),
              end: formatMonthPart(t, season.end, locale, "short"),
            })
          : t("compare.allYear")}
      </td>
      <td className={CELL_CLASS}>
        {clearest.isUniform
          ? t("compare.uniform")
          : formatMonths(t, clearest.months, locale, "short")}{" "}
        <span className="block text-xs whitespace-nowrap text-muted-foreground sm:text-sm">
          {t("compare.cloudValue", { cloud: clearest.cloud })}
        </span>
      </td>
      <td className={`${CELL_CLASS} text-right`}>{horizon}</td>
      <td className={`${CELL_CLASS} text-right`}>{overhead}</td>
    </tr>
  );
}
