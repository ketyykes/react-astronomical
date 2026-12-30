import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { CityLinks } from "@/components/city-links";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { isCrossingMeridian, OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";

import type { ConstellationDetails } from "../constellation-details.server";
import { getAnswerSentences, getNextMonthText } from "../constellation-text";

const LINK_CLASS =
  "underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 開頭的答案：所選城市何時、往哪裡看，以及今晚看不看得到；每句都可單獨引用 */
export function ConstellationAnswer({
  details,
  city,
}: {
  details: ConstellationDetails;
  city: City;
}) {
  const { t } = useTranslation(["constellations", "common", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const { id, visibility, visibleStars, elsewhere, nightStart, currentMonth } = details;
  const separator = locale === "en" ? " " : "";

  // 英文句子之間需要空格，中文不用
  const joinSentences = (sentences: string[]) => sentences.join(separator);

  return (
    <div className="space-y-4">
      <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
        <p>
          {joinSentences(getAnswerSentences(t, details, city, locale))}
          {elsewhere.length > 0 && (
            <>
              {separator}
              <Trans
                t={t}
                i18nKey="detail.hidden.cities"
                components={{ cities: <CityLinks ids={elsewhere} /> }}
              />
            </>
          )}
        </p>
        {id === "cru" && city.timeZone === "Asia/Taipei" && (
          <p className="tabular-nums">
            <Trans
              t={t}
              i18nKey="detail.hidden.cruxInTaiwan"
              components={{
                spots: <Link to={getCityPath("/stargazing/taiwan")} className={LINK_CLASS} />,
              }}
            />
          </p>
        )}
        {id === "car" && city.timeZone === "Asia/Taipei" && (
          <p className="tabular-nums">
            <Trans
              t={t}
              i18nKey="detail.canopusInTaiwan"
              components={{ wiki: <SourceLink href="https://zh.wikipedia.org/wiki/老人星" /> }}
            />
          </p>
        )}
        {visibility.status !== "hidden" && <p className="tabular-nums">{getTonightText()}</p>}
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {joinSentences(getNotes())}
      </p>
    </div>
  );

  function getNotes(): string[] {
    const altitude = t("detail.note.altitude");
    if (visibility.status === "hidden") {
      return [altitude];
    }
    const [star] = visibleStars;
    const basis = star ? t("detail.note.star", { star: star.name }) : t("detail.note.center");
    return [basis, t("detail.note.months"), altitude];
  }

  function getTonightText(): string {
    const { tonight } = visibility;
    const common = {
      date: formatDate(nightStart, locale, city.timeZone),
      // 只看得到一部分時，時刻與月份以其中最亮的那顆星計算
      name: visibleStars[0]?.name ?? t(`names.${id}`),
    };
    if (!tonight) {
      return t("detail.tonight.none", {
        ...common,
        month: getNextMonthText(t, visibility.nextMonth!, currentMonth, locale),
      });
    }

    const { bestTime, azimuth, altitude } = tonight;
    const values = {
      ...common,
      time: formatTime(bestTime, locale, city.timeZone),
      direction: t(`common:directions.${getDirectionKey(azimuth)}`),
      altitude: Math.round(altitude),
    };
    const suffix = altitude >= OVERHEAD_ALTITUDE ? "Overhead" : "";
    // 整夜都在上升或下降時，最高的時刻是天亮前或天黑時；否則會經過正南或正北，方向與仰角同上一句
    if (isCrossingMeridian(azimuth)) {
      const isAfterMidnight =
        getLocalDate(bestTime, city.timeZone) !== getLocalDate(nightStart, city.timeZone);
      return t(isAfterMidnight ? "detail.tonight.afterMidnight" : "detail.tonight.highest", values);
    }
    return t(`detail.tonight.${azimuth > 180 ? "dusk" : "dawn"}${suffix}`, values);
  }
}
