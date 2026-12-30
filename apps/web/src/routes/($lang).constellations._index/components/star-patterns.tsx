import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatMonthName, OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
import { getDirectionKey } from "@/lib/direction";
import { formatTime } from "@/lib/format-time";

import type { StarGuide } from "../star-guide.server";
import { LineGlyph } from "./constellation-row";

const ASTERISMS = "https://science.nasa.gov/solar-system/skywatching/what-are-asterisms/";

/** 四季的大三角：由哪幾顆亮星組成、今晚什麼時候往哪裡看 */
export function StarPatterns({
  patterns,
  city,
  isTonight,
}: {
  patterns: StarGuide["patterns"];
  city: City;
  isTonight: boolean;
}) {
  const { t } = useTranslation(["star-guide", "constellations", "common", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const night = t(isTonight ? "constellations:night.tonight" : "constellations:night.other");

  function getTonightText({ tonight, nextMonth }: StarGuide["patterns"][number]): string {
    if (tonight) {
      return t(
        tonight.altitude >= OVERHEAD_ALTITUDE ? "patterns.tonightOverhead" : "patterns.tonight",
        {
          time: formatTime(tonight.bestTime, locale, city.timeZone),
          direction: t(`common:directions.${getDirectionKey(tonight.azimuth)}`),
          altitude: Math.round(tonight.altitude),
        },
      );
    }
    if (nextMonth === null) return t("patterns.hidden", { city: t(`cities:${city.id}`) });
    return t("patterns.later", { night, month: formatMonthName(nextMonth, locale) });
  }

  return (
    <ContentSection
      title={t("patterns.title")}
      note={t("patterns.note", { night, city: t(`cities:${city.id}`) })}
    >
      <ul className="border-t border-foreground">
        {patterns.map((pattern) => (
          <li key={pattern.id} className="flex items-start gap-x-4 border-b py-3">
            <LineGlyph path={pattern.glyph} />
            <div className="min-w-0">
              <h3 className="font-bold">{t(`patterns.names.${pattern.id}`)}</h3>
              <p className="tabular-nums">{getTonightText(pattern)}</p>
              <ul
                aria-label={t("patterns.stars")}
                className="mt-1 flex flex-wrap gap-x-4 text-sm leading-relaxed"
              >
                {pattern.stars.map(({ constellation, name }) => (
                  <li key={name}>
                    {name}{" "}
                    <Link
                      to={getCityPath(`/constellations/${constellation}`)}
                      className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                    >
                      {t(`constellations:names.${constellation}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        <Trans
          t={t}
          i18nKey="patterns.about"
          components={{ nasa: <SourceLink href={ASTERISMS} /> }}
        />
      </p>
    </ContentSection>
  );
}
