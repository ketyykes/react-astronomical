import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { PlanetGlyph } from "@/components/planet-glyph";
import { useLocale } from "@/hooks/use-locale";
import type { BirthdaySky } from "@/lib/astronomy/birthday.server";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";
import { formatFullDate, getLocalDate } from "@/lib/format-time";

import { getAge } from "../age";

/** 七顆行星上的年齡；每列底線上的粗線以水星為全長，同一比例畫出差距 */
export function PlanetAges({ sky, city, now }: { sky: BirthdaySky; city: City; now: Date }) {
  const { t } = useTranslation(["birthday", "planets"]);
  const { locale } = useLocale();
  const { planetAges } = sky;
  const count = getAge(sky.date, getLocalDate(now, city.timeZone));

  // 年紀小的人在外側行星上會四捨五入成 0.0，和今天出生分不出來
  function getYearsText(years: number): string {
    if (years > 0 && years < 0.05) {
      return t("ages.lessThan", { years: formatNumber(0.1, locale, 1) });
    }
    return formatNumber(years, locale, 1);
  }

  return (
    <ContentSection title={t("ages.title")} note={t("ages.note", { count })}>
      <ul className="border-t border-foreground">
        {planetAges.map(({ id, years, nextBirthday }) => (
          <li
            key={id}
            className="relative grid grid-cols-[2rem_1fr_auto] items-center gap-x-3 border-b py-4 sm:grid-cols-[2.5rem_1fr_auto] sm:gap-x-5"
          >
            <PlanetGlyph id={id} className="size-8 sm:size-10" />
            <div className="min-w-0">
              <h3 className="text-lg font-bold">{t(`planets:names.${id}`)}</h3>
              <p className="text-sm text-muted-foreground tabular-nums">
                {t("ages.nextBirthday")}{" "}
                <time dateTime={nextBirthday} className="max-sm:block">
                  {formatFullDate(new Date(nextBirthday), locale, "UTC")}
                </time>
              </p>
            </div>
            <p className="text-3xl tabular-nums sm:text-4xl">
              <Trans
                t={t}
                i18nKey="ages.value"
                values={{ years: getYearsText(years) }}
                components={{ unit: <span className="text-base" /> }}
              />
            </p>
            <span
              aria-hidden
              className="absolute -bottom-0.5 left-0 h-[3px] bg-planet"
              // 剛出生時全部是 0，不畫線
              style={{ width: years > 0 ? `${(years / planetAges[0].years) * 100}%` : 0 }}
            />
          </li>
        ))}
      </ul>
    </ContentSection>
  );
}
