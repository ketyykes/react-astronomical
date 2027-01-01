import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { formatDate } from "@/lib/format-time";

import type { SunConstellations } from "../sun-constellations.server";

/** 標題下方的文字：經過的日期、占星說的是哪個，以及蛇夫座的日期 */
export function SunAnswer({ constellations, sign }: SunConstellations) {
  const { t } = useTranslation(["zodiac", "sky"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const [current] = constellations;
  const ophiuchus = constellations.find(({ id }) => id === "oph")!;
  const formatDay = (date: string) => formatDate(new Date(date), locale, "UTC");
  const isSame = sign === current.id;

  return (
    <div data-testid="sun-answer" className="space-y-3 leading-relaxed text-pretty">
      <p className="text-lg leading-relaxed">
        <Trans
          t={t}
          i18nKey="answer.period"
          values={{
            name: t(`sky:constellations.${current.id}`),
            from: formatDay(current.from),
            to: formatDay(current.to),
          }}
          count={current.days}
          components={{
            constellation: (
              <Link
                to={getCityPath(`/constellations/${current.id}`)}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
      <p>{t(isSame ? "answer.sameSign" : "answer.sign", { sign: t(`signs.${sign}`) })}</p>
      <p>
        {current === ophiuchus
          ? t("answer.inOphiuchus")
          : t("answer.ophiuchus", {
              from: formatDay(ophiuchus.from),
              to: formatDay(ophiuchus.to),
            })}
      </p>
    </div>
  );
}
