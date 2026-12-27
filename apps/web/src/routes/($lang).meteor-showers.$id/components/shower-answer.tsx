import { Fragment } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import type { City, CityId } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatFullDate } from "@/lib/eclipse-format";
import { formatTime } from "@/lib/format-time";
import { getViewingText, roundToHour } from "@/lib/meteor-format";

import type { ShowerDetails } from "../shower-details.server";

// 仰角達到這個度數時接近頭頂，方位沒有參考價值
const OVERHEAD_ALTITUDE = 75;

/** 開頭的答案：所選城市何時看、大約幾顆、朝哪個方向，每句都可單獨引用 */
export function ShowerAnswer({ details, city }: { details: ShowerDetails; city: City }) {
  const { t } = useTranslation(["meteors", "cities"]);
  const { locale } = useLocale();
  const { best, bestTime, elsewhere } = details;
  const cityName = t(`cities:${city.id}`);
  const peak = roundToHour(details.peak);
  const time = formatTime(peak, locale, city.timeZone);

  function getFollowUp() {
    if (best && bestTime) {
      const values = {
        time: formatTime(bestTime, locale, city.timeZone),
        altitude: Math.round(best.radiantAltitude),
      };
      if (best.radiantAltitude >= OVERHEAD_ALTITUDE) {
        return t("detail.radiantOverhead", values);
      }
      return t("detail.radiant", {
        ...values,
        direction: t(`detail.directions.${getDirectionKey(best.radiantAzimuth)}`),
      });
    }
    if (elsewhere.length === 0) {
      return t("detail.nowhere");
    }
    return (
      <Trans
        t={t}
        i18nKey="detail.elsewhere"
        components={{ cities: <CityLinks ids={elsewhere} /> }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
        <p>
          {getViewingText(t, details, cityName, locale, city.timeZone)}
          {/* 英文句子之間需要空格，中文不用 */}
          {locale === "en" && " "}
          {getFollowUp()}
        </p>
        <p>
          {t("detail.peak", {
            date: formatFullDate(peak, locale, city.timeZone),
            time,
            hour: Number(time.slice(0, 2)),
            city: cityName,
          })}
        </p>
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("answer.note")}
      </p>
    </div>
  );
}

/** 城市名稱的清單，點選後切換觀測城市 */
function CityLinks({ ids }: { ids: CityId[] }) {
  const { t } = useTranslation("cities");
  const { locale } = useLocale();
  const parts = new Intl.ListFormat(locale).formatToParts(ids.map((id) => t(id)));
  let index = 0;

  return parts.map(({ type, value }) => {
    if (type === "literal") {
      return <Fragment key={`literal-${index}`}>{value}</Fragment>;
    }
    const id = ids[index++];
    return (
      <Link
        key={id}
        to={{ search: `?city=${id}` }}
        className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      >
        {value}
      </Link>
    );
  });
}
