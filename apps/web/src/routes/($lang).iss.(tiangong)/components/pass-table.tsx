import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { IssPass, IssPassPoint } from "@/lib/astronomy/iss-passes.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime, getFormatter } from "@/lib/format-time";

import { getPassMinutes } from "../pass-text";
import { CHART_ID, getPassParam } from "../selected-pass";
import { useStation } from "../station-context";

export const PASSES_ID = "passes";

export function PassTable({
  passes,
  clouds,
  selectedIndex,
  city,
}: {
  passes: IssPass[];
  // 各次過境最高點時的雲量（%），沒有預報時為 null
  clouds: (number | null)[];
  selectedIndex: number;
  city: City;
}) {
  const { t } = useTranslation(["iss", "cities"]);
  const station = useStation();
  const getCityPath = useCityPath();
  const highest = passes.reduce((a, b) => (b.peak.altitude > a.peak.altitude ? b : a));

  return (
    <div id={PASSES_ID} className="scroll-mt-4">
      <ContentSection
        title={t("passes.title")}
        note={t("passes.note", { city: t(`cities:${city.id}`) })}
      >
        <table
          aria-label={t("passes.title")}
          className="w-full text-left text-sm tabular-nums sm:text-base"
        >
          <thead className="text-xs text-muted-foreground sm:text-sm">
            <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-2">
              <th scope="col">{t("passes.date")}</th>
              <th scope="col">{t("passes.start")}</th>
              <th scope="col">{t("passes.peak")}</th>
              <th scope="col">{t("passes.end")}</th>
              <th scope="col" className="text-right">
                {t("passes.duration")}
              </th>
            </tr>
          </thead>
          <tbody>
            {passes.map((pass, index) => (
              <PassRow
                key={pass.start.time.toISOString()}
                pass={pass}
                cloud={clouds[index]}
                // 下一次是預設值，網址不必指定
                path={getCityPath(
                  index === 0 ? station.path : `${station.path}?pass=${getPassParam(pass)}`,
                )}
                isSelected={index === selectedIndex}
                // 只有一次時不必比較
                isBest={pass === highest && passes.length > 1}
                city={city}
              />
            ))}
          </tbody>
        </table>
        <p className="mt-6 text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("passes.legend")}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey="passes.cloudNote"
            components={{
              met: (
                <SourceLink href="https://api.met.no/weatherapi/locationforecast/2.0/documentation" />
              ),
              license: <SourceLink href="https://creativecommons.org/licenses/by/4.0/" />,
              stargazing: (
                <Link
                  to={getCityPath("/stargazing")}
                  className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                />
              ),
            }}
          />
        </p>
      </ContentSection>
    </div>
  );
}

function PassRow({
  pass,
  cloud,
  path,
  isSelected,
  isBest,
  city,
}: {
  pass: IssPass;
  cloud: number | null;
  path: string;
  isSelected: boolean;
  isBest: boolean;
  city: City;
}) {
  const { t } = useTranslation("iss");
  const { locale } = useLocale();
  const { start, startReason, peak, end, endReason } = pass;
  const weekdayFormatter = getFormatter(locale, { timeZone: city.timeZone, weekday: "short" });
  const minutes = getPassMinutes(pass);

  return (
    <tr className="border-b *:align-baseline *:not-last:pr-2 [&>td]:py-3">
      <th scope="row" className="font-bold">
        {/* 連結填滿整格，方便手指點選 */}
        <Link
          to={`${path}#${CHART_ID}`}
          aria-current={isSelected ? "true" : undefined}
          className="group block py-3 outline-ring focus-visible:outline-2"
        >
          <span className="underline decoration-input underline-offset-4 group-hover:decoration-current group-aria-current:decoration-primary group-aria-current:decoration-2">
            {formatDate(start.time, locale, city.timeZone, "short")}
          </span>{" "}
          <span className="block text-xs font-normal text-muted-foreground sm:inline">
            {weekdayFormatter.format(start.time)}
          </span>
          {/* 同一天可能有兩次，以時刻區別 */}
          <span className="sr-only">
            {" "}
            {t("passes.show", { time: formatTime(start.time, locale, city.timeZone) })}
          </span>
          {isBest && (
            <span className="mt-1 block text-xs text-primary sm:text-sm">{t("passes.best")}</span>
          )}
          {isSelected && (
            <span className="mt-1 block text-xs font-normal sm:text-sm">{t("passes.current")}</span>
          )}
        </Link>
      </th>
      <PointCell
        point={start}
        note={startReason === "horizon" ? undefined : t(`passes.startReasons.${startReason}`)}
        city={city}
      />
      <PointCell
        point={peak}
        note={
          cloud === null
            ? t("passes.cloudMissing")
            : t("passes.cloud", { percent: Math.round(cloud) })
        }
        city={city}
      />
      <PointCell
        point={end}
        note={endReason === "horizon" ? undefined : t(`passes.endReasons.${endReason}`)}
        city={city}
      />
      <td className="text-right">
        {minutes === 0 ? t("passes.underMinute") : t("passes.minutes", { count: minutes })}
      </td>
    </tr>
  );
}

/** 時刻、方向與仰角；note 是在半空中出現或消失的原因，或最高點時的雲量 */
function PointCell({
  point: { time, altitude, azimuth },
  note,
  city,
}: {
  point: IssPassPoint;
  note?: string;
  city: City;
}) {
  const { t } = useTranslation("sky");
  const { locale } = useLocale();

  return (
    <td>
      <time dateTime={time.toISOString()}>{formatTime(time, locale, city.timeZone)}</time>{" "}
      <span className="block text-xs text-muted-foreground sm:text-sm">
        {t(`directions.${getDirectionKey(azimuth)}`)} {Math.round(altitude)}°
      </span>
      {note && <span className="mt-1 block text-xs sm:text-sm">{note}</span>}
    </td>
  );
}
