import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { TaiwanSpotsLink } from "@/components/taiwan-spots-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { MIN_CORE_ALTITUDE, type MilkyWayNight } from "@/lib/astronomy/milky-way";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";

import { formatMoonNote, formatWindows, getBestValues } from "../milky-way-format";

// 銀河中心的赤緯，決定各緯度最高能升到幾度
const CORE_DECLINATION = -29.03;

/** 開頭的答案：今晚看不看得到、原因與下一次；nights 的第一筆是今晚 */
export function MilkyWayAnswer({
  nights,
  city,
  now,
}: {
  nights: MilkyWayNight[];
  city: City;
  now: Date;
}) {
  const { t } = useTranslation(["milky-way", "sky", "cities", "common"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const context = { t, locale, timeZone: city.timeZone };
  const cityName = t(`cities:${city.id}`);
  const [tonight, ...others] = nights;
  const describe = (night: MilkyWayNight) => ({
    window: formatWindows(night, context),
    ...getBestValues(night, context),
  });

  if (tonight.reason === "low") {
    const altitude = Math.min(90 + CORE_DECLINATION - city.latitude, MIN_CORE_ALTITUDE);
    return (
      <Answer>
        <p>{t("answer.low", { city: cityName, altitude: formatNumber(altitude, locale, 1) })}</p>
        <p>
          <Trans
            t={t}
            i18nKey="answer.lowOther"
            components={{
              cyg: (
                <Link
                  to={getCityPath("/constellations/cyg")}
                  className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                />
              ),
            }}
          />{" "}
          {t("answer.dark")}
        </p>
      </Answer>
    );
  }

  const isOver = !tonight.reason && now.getTime() >= tonight.windows.at(-1)!.end;
  const next = others.find(({ reason }) => !reason);
  const sentences = [];
  if (tonight.reason) {
    sentences.push(t("answer.hidden", { city: cityName, reason: t(`reasons.${tonight.reason}`) }));
  } else if (isOver) {
    sentences.push(t("answer.over", { window: formatWindows(tonight, context) }));
  } else {
    sentences.push(t("answer.visible", describe(tonight)), formatMoonNote(tonight, context));
  }
  if (tonight.reason || isOver) {
    sentences.push(next ? t("answer.next", describe(next)) : t("answer.none"));
  }

  return (
    <Answer>
      <p>{sentences.join(locale === "en" ? " " : "")}</p>
      <p>{t("answer.dark")}</p>
      <p className="flex flex-wrap gap-x-6 gap-y-2 text-base">
        <Link
          to={getCityPath("/stargazing")}
          className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("answer.clouds")}
        </Link>{" "}
        <TaiwanSpotsLink city={city} />
      </p>
    </Answer>
  );
}

function Answer({ children }: { children: ReactNode }) {
  return (
    <div
      data-testid="milky-way-answer"
      className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty tabular-nums"
    >
      {children}
    </div>
  );
}
