import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { EclipseGlyph } from "@/components/eclipse-glyph";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { type EclipseType, formatDuration, getPercent } from "@/lib/eclipse-format";
import { formatFullDate, formatTime } from "@/lib/format-time";

import type { NextLunarEclipse, NextSolarEclipse, NextTotalEclipse } from "../city-eclipses.server";

const LINK_STYLE =
  "font-bold underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 開頭的答案：所選城市下一次看得到的日食與月食，以及全球下一次日全食，每句都可單獨引用 */
export function NextEclipses({
  solar,
  lunar,
  bloodMoon,
  total,
  city,
}: {
  solar: NextSolarEclipse | null;
  lunar: NextLunarEclipse | null;
  // 下一次看得到全食階段的月全食
  bloodMoon: NextLunarEclipse | null;
  total: NextTotalEclipse | null;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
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
          <Answer eclipse={lunar} city={city}>
            {locale === "en" && " "}
            {bloodMoon?.slug === lunar.slug ? (
              t("answer.isBloodMoon")
            ) : (
              <BloodMoon eclipse={bloodMoon} city={city} />
            )}
          </Answer>
        ) : (
          <p>{t("answer.lunarNone", { city: cityName })}</p>
        )}
        {total && (
          <p>
            <Trans
              t={t}
              i18nKey="answer.nextTotal"
              values={{
                // 與專頁的標題一致，以世界時的日期表示
                date: formatFullDate(total.peak, locale, "UTC"),
                place: total.place,
                duration: formatDuration(t, "solar", total.durationSeconds),
              }}
              components={{
                event: <Link to={getCityPath(`/eclipses/${total.slug}`)} className={LINK_STYLE} />,
              }}
            />
          </p>
        )}
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("answer.penumbralNote")}
      </p>
    </div>
  );
}

/** 下一次看得到的月食不是血月時，另外寫出要等到什麼時候 */
function BloodMoon({ eclipse, city }: { eclipse: NextLunarEclipse | null; city: City }) {
  const { t } = useTranslation("eclipses");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  if (!eclipse) return t("answer.noBloodMoon");

  return (
    <Trans
      t={t}
      i18nKey="answer.bloodMoon"
      values={{
        date: formatFullDate(eclipse.time, locale, city.timeZone),
        duration: formatDuration(t, "lunar", eclipse.fullSeconds),
      }}
      components={{
        event: <Link to={getCityPath(`/eclipses/${eclipse.slug}`)} className={LINK_STYLE} />,
      }}
    />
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
  const getCityPath = useCityPath();
  const { time, visibleBegin, visibleEnd, obscuration, fullSeconds } = eclipse;

  const detailValues = {
    time: formatTime(time, locale, city.timeZone),
    begin: formatTime(visibleBegin, locale, city.timeZone),
    end: formatTime(visibleEnd, locale, city.timeZone),
    percent: getPercent(obscuration),
    duration: formatDuration(t, eclipse.type, fullSeconds),
  };

  let detail: string;
  let kind: string;
  if (eclipse.type === "solar") {
    detail = t(`answer.solarDetail.${eclipse.detail}`, detailValues);
    kind = t(`solar.${eclipse.kind}`);
  } else {
    detail = t(`answer.lunarDetail.${eclipse.detail}`, detailValues);
    kind = t(`lunar.${eclipse.kind}`);
  }

  // 全食時月亮在地平線下，實際只看得到偏食，示意圖也畫成偏食
  const glyphType: EclipseType =
    eclipse.detail === "totalMissed" ? { type: "lunar", kind: "partial" } : eclipse;
  const date = formatFullDate(time, locale, city.timeZone);

  return (
    <div className="flex items-start gap-4 sm:gap-6">
      <EclipseGlyph {...glyphType} obscuration={obscuration} className="mt-1 size-14 sm:size-20" />
      <p>
        <Trans
          t={t}
          i18nKey={`answer.${eclipse.type}`}
          values={{ city: t(`cities:${city.id}`), date, kind, detail }}
          components={{
            event: <Link to={getCityPath(`/eclipses/${eclipse.slug}`)} className={LINK_STYLE} />,
          }}
        />
        {children}
      </p>
    </div>
  );
}
