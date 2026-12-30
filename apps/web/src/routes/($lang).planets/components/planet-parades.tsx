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
import {
  formatDate,
  formatFullDate,
  formatTime,
  getLocalDate,
  roundToMinute,
} from "@/lib/format-time";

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

const LINK_CLASS =
  "underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 接下來什麼時候同時看得到四、五顆肉眼行星，依所選城市計算 */
export function PlanetParades({
  parades: { parades, complete },
  now,
  city,
}: {
  parades: Parades;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["planets", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const cityName = t(`cities:${city.id}`);

  function getNextText({ session, start, end }: ParadeRecord): string {
    // 只有一天的，當天仍寫那一天
    const isOngoing = start !== end && start <= getLocalDate(now, city.timeZone);
    let key: "ongoing" | "nextDay" | "next" = start === end ? "nextDay" : "next";
    if (isOngoing) key = "ongoing";
    const isShort = locale === "zh-TW" && start.slice(0, 4) === end.slice(0, 4);
    return t(`parades.${key}`, {
      city: cityName,
      session: t(`parades.sessions.${session}`),
      start: formatFullDate(toDate(start), locale, "UTC"),
      end: (isShort && !isOngoing ? formatDate : formatFullDate)(toDate(end), locale, "UTC"),
    });
  }

  return (
    <div id="planet-parades" className="scroll-mt-4">
      <ContentSection title={t("parades.title")} note={t("parades.note", { city: cityName })}>
        <div className="max-w-prose space-y-4 text-pretty">
          <p className="text-lg leading-relaxed tabular-nums">
            {parades.length > 0 ? getNextText(parades[0]) : t("parades.none", { city: cityName })}
            {parades.length > 0 && locale === "en" && " "}
            {complete && (
              <Trans
                t={t}
                i18nKey="parades.complete"
                values={{
                  date: formatFullDate(toDate(complete.date), locale, "UTC"),
                  session: t(`parades.sessions.${complete.session}`),
                }}
                count={Math.round((Date.parse(complete.end) - Date.parse(complete.start)) / MINUTE)}
                components={{
                  night: (
                    <Link
                      to={getCityPath(`/planets?date=${complete.night}`)}
                      className={LINK_CLASS}
                    />
                  ),
                }}
              />
            )}
            {parades.length > 0 && !complete && t("parades.neverComplete", { city: cityName })}
          </p>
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
              <ParadeRow key={`${parade.session}-${parade.start}`} parade={parade} city={city} />
            ))}
          </ol>
        )}
      </ContentSection>
    </div>
  );
}

/** 一段期間；中途換了行星時分段寫。最久的那一次連到那一晚的行星 */
function ParadeRow({
  parade: { session, start, end, segments },
  city: { timeZone },
}: {
  parade: ParadeRecord;
  city: City;
}) {
  const { t } = useTranslation("planets");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const isWhole = segments.length === 1 && segments[0].start === start;

  return (
    <li className="border-b py-4 tabular-nums">
      <h3 className="font-bold min-[20rem]:break-keep">
        {formatPeriod(t, locale, start, end)}{" "}
        <span className="font-normal text-muted-foreground">
          {t(`parades.sessions.${session}`)}
        </span>
      </h3>
      <ul className="mt-1 space-y-2">
        {segments.map(({ best, planets, ...segment }) => {
          const [from, to] = [best.start, best.end].map(
            (time) => new Date(roundToMinute(Date.parse(time))),
          );
          return (
            <li key={segment.start} className="leading-relaxed text-pretty">
              {!isWhole &&
                t("parades.segment", {
                  period: formatDays(t, locale, segment.start, segment.end),
                })}
              {new Intl.ListFormat(locale).format(planets.map((id) => t(`names.${id}`)))}{" "}
              <Link
                to={getCityPath(`/planets?date=${best.night}`)}
                className={`block w-fit text-sm ${LINK_CLASS}`}
              >
                {t("parades.best", {
                  date: formatDate(from, locale, timeZone),
                  from: formatTime(from, locale, timeZone),
                  to: formatTime(to, locale, timeZone),
                  count: (to.getTime() - from.getTime()) / MINUTE,
                })}
              </Link>
            </li>
          );
        })}
      </ul>
    </li>
  );
}
