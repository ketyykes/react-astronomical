import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatTime, getFormatter } from "@/lib/format-time";

import type { NextLunarEclipse, NextSolarEclipse } from "../city-eclipses.server";
import { useEclipsePath } from "../use-eclipse-path";
import { EclipseGlyph } from "./eclipse-glyph";
import { getPercent } from "./get-percent";

/** 開頭的答案：所選城市下一次看得到的日食與月食，每句都可單獨引用 */
export function NextEclipses({
  solar,
  lunar,
  city,
}: {
  solar: NextSolarEclipse | null;
  lunar: NextLunarEclipse | null;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const cityName = t(`cities:${city.id}`);

  return (
    <div className="space-y-6">
      <div className="grid gap-x-12 gap-y-8 text-lg leading-relaxed text-pretty lg:grid-cols-2">
        {solar ? (
          <Answer eclipse={solar} city={city}>
            {solar.globalKind !== solar.kind && solar.globalKind !== "partial" && (
              <>
                {/* 英文句子之間需要空格，中文不用 */}
                {locale === "en" && " "}
                {t(`answer.solarElsewhere.${solar.globalKind}`)}
              </>
            )}
          </Answer>
        ) : (
          <p>{t("answer.solarNone", { city: cityName })}</p>
        )}
        {lunar ? (
          <Answer eclipse={lunar} city={city} />
        ) : (
          <p>{t("answer.lunarNone", { city: cityName })}</p>
        )}
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("answer.penumbralNote")}
      </p>
    </div>
  );
}

function Answer({
  eclipse,
  city,
  children,
}: {
  eclipse: NextSolarEclipse | NextLunarEclipse;
  city: City;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const getEclipsePath = useEclipsePath();
  const { time, visibleBegin, visibleEnd, obscuration, fullSeconds } = eclipse;

  const detailValues = {
    time: formatTime(time, locale, city.timeZone),
    begin: formatTime(visibleBegin, locale, city.timeZone),
    end: formatTime(visibleEnd, locale, city.timeZone),
    percent: getPercent(obscuration),
    duration: getDuration(fullSeconds),
  };

  // 日全食只有幾分鐘，差幾秒也有意義；月全食以分鐘表示
  function getDuration(seconds: number) {
    if (eclipse.type === "lunar") {
      return t("answer.minutes", { minutes: Math.max(1, Math.round(seconds / 60)) });
    }
    return t("answer.minutesSeconds", {
      minutes: Math.floor(seconds / 60),
      seconds: Math.round(seconds % 60),
    });
  }

  let detail: string;
  let kind: string;
  if (eclipse.type === "solar") {
    detail = t(`answer.solarDetail.${eclipse.detail}`, detailValues);
    kind = t(`solar.${eclipse.kind}`);
  } else {
    detail = t(`answer.lunarDetail.${eclipse.detail}`, detailValues);
    kind = t(`lunar.${eclipse.kind}`);
  }

  const date = getFormatter(locale, {
    timeZone: city.timeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(time);

  return (
    <div className="flex items-start gap-4 sm:gap-6">
      <EclipseGlyph {...eclipse} className="mt-1 size-14 sm:size-20" />
      <p>
        <Trans
          t={t}
          i18nKey={`answer.${eclipse.type}`}
          values={{ city: t(`cities:${city.id}`), date, kind, detail }}
          components={{
            event: (
              <Link
                to={getEclipsePath(eclipse.slug)}
                className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
        {children}
      </p>
    </div>
  );
}
