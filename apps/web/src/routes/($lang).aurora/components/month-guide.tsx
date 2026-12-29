import { cn } from "@react-astronomical/ui/lib/utils";
import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { PlaceClimate } from "@/lib/aurora/climate.server";
import type { AuroraPlace } from "@/lib/aurora/places";

import { formatMonthPart, formatMonths, joinSentences } from "../aurora-format";
import { getPowerUrl, SOURCE_PAGES } from "./official-pages";

// 長條的高度（px）：24 小時或 100% 是滿格
const BAR_HEIGHT = 64;

/** 所選地點幾月去最好：天黑又沒有雲的時間最長的月份、看得到極光的期間，以及 12 個月的天黑時數與平均雲量 */
export function MonthGuide({
  place,
  climate: { clouds, darkHours, longestMonth, season, best },
  stormYears,
}: {
  place: AuroraPlace;
  climate: PlaceClimate;
  // 統計磁暴日數的起訖年份
  stormYears: number[];
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const title = t("months.title", { place: t(`places.${place.id}`) });
  const sentences = [
    t("months.best", { months: formatMonths(t, best.months, locale), hours: best.hours }),
    season
      ? t("months.season", {
          start: formatMonthPart(t, season.start, locale),
          end: formatMonthPart(t, season.end, locale),
        })
      : t("months.allYear", { month: formatMonths(t, [longestMonth], locale) }),
  ];

  return (
    <ContentSection title={title} note={t("months.note")}>
      <p className="max-w-prose text-lg leading-relaxed text-pretty tabular-nums">
        {joinSentences(sentences, locale)}
      </p>
      <table aria-label={title} className="mt-6 w-full table-fixed text-center tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr>
            {darkHours.map((_, index) => (
              <th
                key={index}
                scope="col"
                className={cn(
                  "pb-2 font-normal",
                  best.months.includes(index + 1) && "font-bold text-foreground",
                )}
              >
                {/* 欄很窄，只看得到數字；標題的文字由朗讀軟體讀出 */}
                <span aria-hidden>{index + 1}</span>
                <span className="sr-only">{formatMonths(t, [index + 1], locale)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <MonthRow
          label={t("months.dark")}
          values={darkHours.map(Math.round)}
          maximum={24}
          best={best.months}
        />
        <MonthRow label={t("months.cloud")} values={clouds} maximum={100} best={best.months} />
      </table>
      <p className="mt-6 max-w-prose leading-relaxed text-pretty">
        <Trans
          t={t}
          i18nKey="months.storms"
          values={{ from: stormYears[0], to: stormYears[1] }}
          components={{
            gfz: <SourceLink href={SOURCE_PAGES.gfz} />,
            alaska: <SourceLink href={SOURCE_PAGES.alaska} />,
          }}
        />
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        <Trans
          t={t}
          i18nKey="months.source"
          components={{ power: <SourceLink href={getPowerUrl(place)} /> }}
        />
      </p>
    </ContentSection>
  );
}

/** 一列標題與 12 個月的長條；最好的月份用強調色與粗體 */
function MonthRow({
  label,
  values,
  maximum,
  best,
}: {
  label: string;
  values: (number | null)[];
  maximum: number;
  best: number[];
}) {
  return (
    <tbody className="border-t">
      <tr>
        <th
          scope="rowgroup"
          colSpan={values.length}
          className="pt-3 text-left text-sm font-normal text-muted-foreground"
        >
          {label}
        </th>
      </tr>
      <tr>
        {values.map((value, index) => {
          const isBest = best.includes(index + 1);
          return (
            <td key={index} className="px-0.5 pb-4 align-bottom sm:px-1">
              <span
                aria-hidden
                style={{ height: `${((value ?? 0) / maximum) * BAR_HEIGHT}px` }}
                className={cn("block", isBest ? "bg-primary" : "bg-constellation/60")}
              />
              <span className={cn("mt-1 block text-xs sm:text-sm", isBest && "font-bold")}>
                {value ?? "–"}
              </span>
            </td>
          );
        })}
      </tr>
    </tbody>
  );
}
