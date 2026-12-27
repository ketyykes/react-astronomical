import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { IssPass, IssPassPoint } from "@/lib/astronomy/iss-passes.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime, getFormatter } from "@/lib/format-time";

import { getPassMinutes } from "../pass-text";

export function PassTable({ passes, city }: { passes: IssPass[]; city: City }) {
  const { t } = useTranslation(["iss", "cities"]);
  const highest = passes.reduce((a, b) => (b.peak.altitude > a.peak.altitude ? b : a));

  return (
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
          {passes.map((pass) => (
            <PassRow
              key={pass.start.time.toISOString()}
              pass={pass}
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
    </ContentSection>
  );
}

function PassRow({ pass, isBest, city }: { pass: IssPass; isBest: boolean; city: City }) {
  const { t } = useTranslation("iss");
  const { locale } = useLocale();
  const { start, startReason, peak, end, endReason } = pass;
  const weekdayFormatter = getFormatter(locale, { timeZone: city.timeZone, weekday: "short" });
  const minutes = getPassMinutes(pass);

  return (
    <tr className="border-b *:py-3 *:align-baseline *:not-last:pr-2">
      <th scope="row" className="font-bold">
        {formatDate(start.time, locale, city.timeZone, "short")}{" "}
        <span className="block text-xs font-normal text-muted-foreground sm:inline">
          {weekdayFormatter.format(start.time)}
        </span>
        {isBest && (
          <span className="mt-1 block text-xs text-primary sm:text-sm">{t("passes.best")}</span>
        )}
      </th>
      <PointCell
        point={start}
        note={startReason === "horizon" ? undefined : t(`passes.startReasons.${startReason}`)}
        city={city}
      />
      <PointCell point={peak} city={city} />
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

/** 時刻、方向與仰角；note 是在半空中出現或消失的原因 */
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
