import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import { getDirectionKey } from "@/lib/direction";
import type { SightingClouds } from "@/lib/sun-spots/clouds.server";
import {
  formatBearing,
  formatSpotTime,
  NOTABLE_DELAY,
  type SpotText,
} from "@/lib/sun-spots/spot-format";

import type { SpotDetails } from "../spot-details.server";

/** 第一個畫面的答案：幾點、哪個方向、為什麼，以及那時候的雲量 */
export function SpotAnswer({ details }: { details: SpotDetails }) {
  const { t } = useTranslation(["sun-spots", "common"]);
  const { locale } = useLocale();
  const { kind, time, azimuth, landmark, clouds, isForecastPending } = details;
  const direction = t(`common:directions.${getDirectionKey(azimuth)}`);

  return (
    <div data-testid="spot-answer" className="space-y-4 tabular-nums">
      <dl aria-live="polite">
        <dt className="text-lg">{t(`spot.${kind}.label`)}</dt>
        <dd>
          <time
            dateTime={new Date(time).toISOString()}
            className="block text-6xl leading-tight font-bold sm:text-7xl sm:leading-tight"
          >
            {formatSpotTime(time, locale)}
          </time>{" "}
          <span className="text-muted-foreground">
            {landmark
              ? t("spot.near", {
                  direction,
                  azimuth: Math.round(azimuth),
                  landmark: t(`landmarks.${landmark}`),
                })
              : formatBearing(azimuth, t)}
          </span>
        </dd>
      </dl>{" "}
      {clouds && (
        <p className="max-w-prose text-lg leading-relaxed font-bold text-pretty">
          {getCloudText(clouds, t, locale)}
        </p>
      )}{" "}
      <p className="max-w-prose text-lg leading-relaxed text-pretty">
        {getReason(details, t, locale)}
        {locale === "en" && " "}
        {t(`spot.${kind}.light`, {
          time: formatSpotTime(details.civilTime, locale),
          golden: formatSpotTime(details.goldenTime, locale),
        })}
      </p>{" "}
      {isForecastPending && (
        <p className="text-sm text-muted-foreground">{t("spot.clouds.pending")}</p>
      )}
    </div>
  );
}

/** 和平坦的地平線差多少，以及原因 */
function getReason(
  { kind, delay, flatTime, altitude, elevation }: SpotDetails,
  t: SpotText,
  locale: Locale,
): string {
  const minutes = Math.abs(delay);
  if (delay >= NOTABLE_DELAY) {
    return t(`spot.${kind}.blocked`, {
      minutes,
      flat: formatSpotTime(flatTime, locale),
      altitude: Math.max(Math.round(altitude), 1),
    });
  }
  if (delay <= -NOTABLE_DELAY) {
    return t(`spot.${kind}.high`, { minutes, elevation: elevation.toLocaleString("en") });
  }
  return t(`spot.${kind}.similar`);
}

// 低雲超過一半時，才說可能是雲海
const SEA_OF_CLOUDS = 50;

function getCloudText({ cover, rating, below }: SightingClouds, t: SpotText, locale: Locale) {
  if (below === null) return t(`spot.clouds.${rating}`, { cover });

  const ratings = { clear: "highClear", mixed: "highMixed", cloudy: "highCloudy" } as const;
  const sentences = [t(`spot.clouds.${ratings[rating]}`, { cover })];
  if (below >= SEA_OF_CLOUDS) sentences.push(t("spot.clouds.below", { below }));
  return sentences.join(locale === "en" ? " " : "");
}
