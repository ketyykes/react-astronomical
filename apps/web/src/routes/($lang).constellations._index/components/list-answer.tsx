import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

import type { ConstellationList } from "../constellation-list.server";

type Highlight = ConstellationList["highlights"][number];

/** 開頭的答案：今晚看得到幾個，以及最容易認的三個 */
export function ListAnswer({ list, city }: { list: ConstellationList; city: City }) {
  const { t } = useTranslation(["constellations", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  // 清單裡的城市整年都有三個以上容易認的星座
  const [first, second, third] = list.highlights;

  const getTime = ({ bestTime }: Highlight) => formatTime(bestTime, locale, city.timeZone);
  const getLink = ({ id }: Highlight) => (
    <Link
      to={getCityPath(`/constellations/${id}`)}
      className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
    />
  );

  return (
    <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
      <p>
        <Trans
          t={t}
          i18nKey="list.answer"
          values={{
            date: formatDate(list.nightStart, locale, city.timeZone),
            city: t(`cities:${city.id}`),
            count: list.tonightCount,
            firstName: t(`names.${first.id}`),
            firstTime: getTime(first),
            secondName: t(`names.${second.id}`),
            secondTime: getTime(second),
            thirdName: t(`names.${third.id}`),
            thirdTime: getTime(third),
          }}
          components={{ first: getLink(first), second: getLink(second), third: getLink(third) }}
        />
      </p>
      <p>{t("list.scope")}</p>
      <p>
        <Trans
          t={t}
          i18nKey="list.milkyWay"
          components={{
            milkyWay: (
              <Link
                to={getCityPath("/milky-way")}
                className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
    </div>
  );
}
