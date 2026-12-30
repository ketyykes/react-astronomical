import { Trans, useTranslation } from "react-i18next";

import { CityLinks } from "@/components/city-links";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatFullDate, formatTime } from "@/lib/format-time";
import { formatWindow, getViewingText, roundToHour } from "@/lib/meteor-format";

import type { ShowerDetails } from "../shower-details.server";

// 國際流星組織 2027 年曆裡的預測；年份不同就不顯示
const PREDICTIONS = {
  "quadrantids-2027": "https://www.imo.net/files/meteor-shower/cal2027.pdf",
  "perseids-2027": "https://www.imo.net/files/meteor-shower/cal2027.pdf",
};

function isPredictionKey(key: string): key is keyof typeof PREDICTIONS {
  return key in PREDICTIONS;
}

// 仰角達到這個度數時接近頭頂，方位沒有參考價值
const OVERHEAD_ALTITUDE = 75;

/** 開頭的答案：所選城市何時看、大約幾顆、朝哪個方向，每句都可單獨引用 */
export function ShowerAnswer({ details, city }: { details: ShowerDetails; city: City }) {
  const { t } = useTranslation(["meteors", "cities", "common"]);
  const { locale } = useLocale();
  const { best, elsewhere, isPast, betterNight } = details;
  const cityName = t(`cities:${city.id}`);
  const peak = roundToHour(details.peak);
  const time = formatTime(peak, locale, city.timeZone);
  const prediction = `${details.shower.id}-${peak.getUTCFullYear()}`;

  function getFollowUp() {
    if (best) {
      const values = {
        time: formatTime(best.time, locale, city.timeZone),
        altitude: Math.round(best.radiantAltitude),
      };
      if (best.radiantAltitude >= OVERHEAD_ALTITUDE) {
        return t("detail.radiantOverhead", values);
      }
      return t("detail.radiant", {
        ...values,
        direction: t(`common:directions.${getDirectionKey(best.radiantAzimuth)}`),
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
        {isPast && <p>{t(best ? "detail.past" : "detail.pastHidden")}</p>}
        <p>
          {getViewingText(t, details, cityName, locale, city.timeZone)}
          {/* 英文句子之間需要空格，中文不用 */}
          {locale === "en" && " "}
          {getFollowUp()}
        </p>
        {betterNight?.best && (
          <p>
            {t("detail.better", {
              window: formatWindow(t, betterNight.best, locale, city.timeZone),
              count: betterNight.best.rate,
            })}
          </p>
        )}
        <p>
          {t("detail.peak", {
            date: formatFullDate(peak, locale, city.timeZone),
            time,
            hour: Number(time.slice(0, 2)),
            city: cityName,
          })}
        </p>
        {isPredictionKey(prediction) && (
          <p>
            <Trans
              t={t}
              i18nKey={`detail.predictions.${prediction}`}
              components={{ imo: <SourceLink href={PREDICTIONS[prediction]} /> }}
            />
          </p>
        )}
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("answer.note")}
      </p>
    </div>
  );
}
