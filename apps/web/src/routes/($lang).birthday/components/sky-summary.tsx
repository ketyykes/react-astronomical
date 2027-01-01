import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { BirthdaySky } from "@/lib/astronomy/birthday.server";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate, formatTime, getFormatter } from "@/lib/format-time";
import { formatLunarDate } from "@/lib/lunar-format";

import { LUNAR_BIRTHDAY_ID } from "./lunar-birthday";

/** 星圖的文字版：時刻、月相、看得到的行星，以及太陽所在的星座 */
export function SkySummary({ sky, city }: { sky: BirthdaySky; city: City }) {
  const { t } = useTranslation(["birthday", "sky"]);
  const { t: tLunar } = useTranslation("lunar");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const birthday = new Date(sky.date);
  const time = formatTime(sky.chart.time, locale, city.timeZone);

  const sentences = [
    t("summary.moment", {
      date: formatFullDate(birthday, locale, "UTC"),
      weekday: getFormatter(locale, { timeZone: "UTC", weekday: "long" }).format(birthday),
      time,
    }),
  ];
  if (time !== "21:00") {
    sentences.push(t("summary.lateDarkness"));
  }
  if (sky.isTwilightAllNight) {
    sentences.push(t("summary.twilight"));
  }
  sentences.push(
    t("summary.moon", {
      phase: t(`sky:moonPhases.${sky.moon.phase}`),
      percent: Math.round(sky.moon.illumination * 100),
    }),
  );
  if (sky.planets.length > 0) {
    const names = sky.planets.map(({ id }) => t(`sky:planets.${id}`));
    sentences.push(t("summary.planets", { planets: new Intl.ListFormat(locale).format(names) }));
  } else {
    sentences.push(t("summary.noPlanets"));
  }

  return (
    <>
      {/* 英文句子之間需要空格，中文不用 */}
      <p className="text-lg leading-relaxed text-pretty">
        {sentences.join(locale === "en" ? " " : "")}
      </p>
      <p className="leading-relaxed text-pretty text-muted-foreground">
        <Trans
          t={t}
          i18nKey="summary.sun"
          values={{ name: t(`sky:constellations.${sky.sunConstellation}`) }}
          components={{
            constellation: (
              <Link
                to={getCityPath(`/constellations/${sky.sunConstellation}`)}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
            zodiac: (
              <Link
                to={getCityPath(`/constellations/zodiac?date=${sky.date}`)}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
      <p>
        <a
          href={`#${LUNAR_BIRTHDAY_ID}`}
          className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("birthday:lunar.link", { lunar: formatLunarDate(tLunar, sky.lunarBirthday.lunar) })}
        </a>
      </p>
      <p>
        <Link
          to={getCityPath(`/history?date=${sky.date}`)}
          className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("birthday:historyLink", { date: formatDate(birthday, locale, "UTC") })}
        </Link>
      </p>
    </>
  );
}
