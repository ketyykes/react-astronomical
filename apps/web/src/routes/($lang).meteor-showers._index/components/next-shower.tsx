import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { TaiwanSpotsLink } from "@/components/taiwan-spots-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatFullDate, formatTime } from "@/lib/format-time";
import { formatWindow, getViewingText, roundToHour } from "@/lib/meteor-format";

import type { UpcomingShower } from "../upcoming-showers.server";

/** 開頭的答案：下一場流星雨與所選城市的觀賞條件，每句都可單獨引用 */
export function NextShower({ showers, city }: { showers: UpcomingShower[]; city: City }) {
  const { t } = useTranslation(["meteors", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const [next] = showers;
  // 下一場看不到時，改找之後第一場看得到的
  const visible = next.best ? undefined : showers.find(({ best }) => best);
  const cityName = t(`cities:${city.id}`);
  const peak = roundToHour(next.peak);
  const time = formatTime(peak, locale, city.timeZone);

  // 流星雨名稱的連結，文字由翻譯填入
  const getShowerLink = (id: UpcomingShower["id"]) => (
    <Link
      to={getCityPath(`/meteor-showers/${id}`)}
      className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
    />
  );

  return (
    <div className="space-y-4">
      <div className="max-w-prose space-y-4 text-lg leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="answer.next"
            values={{
              name: t(`names.${next.id}`),
              date: formatFullDate(peak, locale, city.timeZone),
              time,
              hour: Number(time.slice(0, 2)),
              city: cityName,
            }}
            components={{
              shower: getShowerLink(next.id),
            }}
          />
        </p>
        <p>
          {getViewingText(t, next, cityName, locale, city.timeZone)}
          {visible?.best && (
            <>
              {locale === "en" && " "}
              <Trans
                t={t}
                i18nKey="answer.nextVisible"
                values={{
                  city: cityName,
                  name: t(`names.${visible.id}`),
                  window: formatWindow(t, visible.best, locale, city.timeZone),
                }}
                components={{ shower: getShowerLink(visible.id) }}
              />
            </>
          )}
        </p>
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("answer.note")}
      </p>
      <p className="flex flex-wrap gap-x-6 gap-y-2">
        <Link
          to={getCityPath("/stargazing")}
          className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("answer.clouds")}
        </Link>{" "}
        <Link
          to={getCityPath("/milky-way")}
          className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("answer.milkyWay")}
        </Link>{" "}
        <TaiwanSpotsLink city={city} />
      </p>
    </div>
  );
}
