import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import type { ParadeRecord, PlanetParades as Parades } from "@/lib/astronomy/planet-parades.server";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";

const NASA =
  "https://science.nasa.gov/solar-system/skywatching/planetary-alignments-and-planet-parades/";
const MINUTE = 60_000;

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);

/** 只有一天時不寫起訖；同一年的結束日期不重複寫年份，英文的年份在後面，兩邊都寫比較清楚 */
function formatPeriod(t: TFunction<"planets">, locale: Locale, start: string, end: string): string {
  if (start === end) return formatFullDate(toDate(start), locale, "UTC");
  const isShort = locale === "zh-TW" && start.slice(0, 4) === end.slice(0, 4);
  return t("parades.range", {
    start: formatFullDate(toDate(start), locale, "UTC"),
    end: (isShort ? formatDate : formatFullDate)(toDate(end), locale, "UTC"),
  });
}

/** 標題已經寫出年份，分段時只寫月日 */
function formatDays(t: TFunction<"planets">, locale: Locale, start: string, end: string): string {
  const [from, to] = [start, end].map((date) => formatDate(toDate(date), locale, "UTC"));
  return start === end ? from : t("parades.range", { start: from, end: to });
}

const getMinutes = ({ start, end }: { start: string; end: string }) =>
  Math.round((Date.parse(end) - Date.parse(start)) / MINUTE);

/** 接下來什麼時候同時看得到四、五顆肉眼行星，依所選城市計算 */
export function PlanetParades({
  parades: { parades, complete },
  city,
}: {
  parades: Parades;
  city: City;
}) {
  const { t } = useTranslation(["planets", "cities"]);
  const { locale } = useLocale();
  const cityName = t(`cities:${city.id}`);

  function getAnswer(): string {
    const [next] = parades;
    if (!next) return t("parades.none", { city: cityName });

    const first = t("parades.next", {
      city: cityName,
      period: formatPeriod(t, locale, next.segments[0].start, next.segments.at(-1)!.end),
      session: t(`parades.sessions.${next.session}`),
    });
    const second = complete
      ? t("parades.complete", {
          date: formatFullDate(toDate(complete.date), locale, "UTC"),
          session: t(`parades.sessions.${complete.session}`),
          count: getMinutes(complete),
        })
      : t("parades.neverComplete", { city: cityName });
    return `${first}${locale === "en" ? " " : ""}${second}`;
  }

  return (
    <div id="planet-parades" className="scroll-mt-4">
      <ContentSection title={t("parades.title")} note={t("parades.note", { city: cityName })}>
        <div className="max-w-prose space-y-4 text-pretty">
          <p className="text-lg leading-relaxed tabular-nums">{getAnswer()}</p>
          <p className="leading-relaxed">
            <Trans
              t={t}
              i18nKey="parades.explain"
              components={{ nasa: <SourceLink href={NASA} /> }}
            />
          </p>
        </div>
        {parades.length > 0 && (
          <ol className="mt-6 border-t border-foreground">
            {parades.map((parade) => (
              <ParadeRow key={parade.lastEnd} parade={parade} city={city} />
            ))}
          </ol>
        )}
      </ContentSection>
    </div>
  );
}

/** 一段期間；中途換了行星時分段寫。最久的那一次連到那一晚的行星 */
function ParadeRow({
  parade: { session, segments },
  city: { timeZone },
}: {
  parade: ParadeRecord;
  city: City;
}) {
  const { t } = useTranslation("planets");
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <li className="border-b py-4 tabular-nums">
      <h3 className="font-bold min-[20rem]:break-keep">
        {formatPeriod(t, locale, segments[0].start, segments.at(-1)!.end)}{" "}
        <span className="font-normal text-muted-foreground">
          {t(`parades.sessions.${session}`)}
        </span>
      </h3>
      <ul className="mt-1 space-y-2">
        {segments.map((segment) => {
          const { best, planets, start, end } = segment;
          return (
            <li key={start} className="leading-relaxed text-pretty">
              {segments.length > 1 &&
                t("parades.segment", { period: formatDays(t, locale, start, end) })}
              {new Intl.ListFormat(locale).format(planets.map((id) => t(`names.${id}`)))}{" "}
              <Link
                to={getCityPath(`/planets?date=${best.night}`)}
                className="block w-fit text-sm underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              >
                {t("parades.best", {
                  date: formatDate(new Date(best.start), locale, timeZone),
                  from: formatTime(new Date(best.start), locale, timeZone),
                  to: formatTime(new Date(best.end), locale, timeZone),
                  count: getMinutes(best),
                })}
              </Link>
            </li>
          );
        })}
      </ul>
    </li>
  );
}
