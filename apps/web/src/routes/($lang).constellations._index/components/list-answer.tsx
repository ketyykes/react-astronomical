import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";

import type { ConstellationList } from "../constellation-list.server";

/** 結論之後的說明：今晚有幾個星座升得夠高，以及最容易認的幾個 */
export function ListAnswer({
  list,
  city,
  date,
}: {
  list: ConstellationList;
  city: City;
  // 不是今晚時所選的日期
  date: string | null;
}) {
  const { t } = useTranslation(["constellations", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const night = t(date === null ? "night.tonight" : "night.other");

  return (
    <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
      <p>
        {t("list.answer", {
          date: (date === null ? formatDate : formatFullDate)(
            list.nightStart,
            locale,
            city.timeZone,
          ),
          city: t(`cities:${city.id}`),
          count: list.tonightCount,
        })}
        {locale === "en" && " "}
        {/* 半夜或建議的時段裡，可能剛好沒有容易認的星座升得夠高 */}
        {list.highlights.length > 0 && (
          <Trans
            t={t}
            i18nKey={`list.easy.${list.highlightPeriod}`}
            components={{
              constellations: <HighlightLinks list={list} city={city} />,
            }}
          />
        )}
      </p>
      <p>{t("list.scope", { night })}</p>
      <p>
        <Trans
          t={t}
          i18nKey="list.milkyWay"
          values={{ night }}
          components={{
            sky: (
              <Link
                to={getCityPath(date === null ? "/sky" : `/sky?date=${date}`)}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
            milkyWay: (
              <Link
                to={getCityPath("/milky-way")}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
            objects: (
              <a
                href="#tonight-objects"
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
    </div>
  );
}

/** 容易認的星座：現在的附上方向，雲最少的時段附上時刻與方向，其他時候附上整晚位置最高的時刻 */
function HighlightLinks({
  list: { highlights, highlightPeriod },
  city,
}: {
  list: ConstellationList;
  city: City;
}) {
  const { t } = useTranslation(["constellations", "common"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  function getNote(index: number): string {
    const { bestTime, altitude, azimuth } = highlights[index];
    const time = formatTime(bestTime, locale, city.timeZone);
    if (highlightPeriod === "night") {
      return index === 0 ? t("list.easy.highestAt", { time }) : time;
    }
    const place = altitude >= OVERHEAD_ALTITUDE ? "overhead" : "direction";
    return t(`list.easy.${place}.${highlightPeriod}`, {
      time,
      direction: t(`common:directions.${getDirectionKey(azimuth)}`),
    });
  }

  let index = -1;
  return new Intl.ListFormat(locale)
    .formatToParts(highlights.map(({ id }) => id))
    .map(({ type, value }) => {
      if (type === "literal") return value;
      index += 1;
      const highlight = highlights[index];
      return (
        <span key={highlight.id}>
          <Link
            to={getCityPath(`/constellations/${highlight.id}`)}
            className="font-bold underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t(`names.${highlight.id}`)}
          </Link>
          {t("list.easy.note", { note: getNote(index) })}
        </span>
      );
    });
}
