import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatWindow, getSkyRates } from "@/lib/meteor-format";

import type { TonightShower } from "../upcoming-showers.server";

// 高山暗空每小時至少這麼多顆，才值得特地出門
const WORTHWHILE_RATE = 5;

function getAnswerKey({ best, isBestNight }: TonightShower) {
  if (!best) return "active";
  if (best.rate < WORTHWHILE_RATE) return "few";
  return isBestNight ? "best" : "good";
}

/** 第一句話：今晚有沒有值得看的流星雨 */
export function TonightAnswer({ tonight, city }: { tonight: TonightShower | null; city: City }) {
  const { t } = useTranslation("meteors");
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  if (!tonight) {
    return <p className="max-w-prose text-2xl leading-snug font-bold">{t("tonight.none")}</p>;
  }
  const { id, best } = tonight;
  return (
    <p className="max-w-prose text-2xl leading-snug font-bold text-pretty tabular-nums">
      <Trans
        t={t}
        i18nKey={`tonight.${getAnswerKey(tonight)}`}
        values={{
          name: t(`names.${id}`),
          window: best && formatWindow(t, best, locale, city.timeZone),
          rate: best && getSkyRates(t, best.rates).darkRate,
        }}
        components={{
          shower: (
            <Link
              to={getCityPath(`/meteor-showers/${id}`)}
              className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
            />
          ),
        }}
      />
    </p>
  );
}
