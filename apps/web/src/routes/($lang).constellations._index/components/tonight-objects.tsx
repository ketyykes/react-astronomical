import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
import { getDirectionKey } from "@/lib/direction";
import { formatTime } from "@/lib/format-time";

import type { StarGuide } from "../star-guide.server";

/** 今晚升得夠高的星雲、星團與星系，由容易到難；詳細說明在各星座頁 */
export function TonightObjects({
  objects,
  city,
  isTonight,
}: {
  objects: StarGuide["objects"];
  city: City;
  isTonight: boolean;
}) {
  const { t } = useTranslation(["star-guide", "constellations", "common", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  if (objects.length === 0) return null;
  const night = t(isTonight ? "constellations:night.tonight" : "constellations:night.other");

  return (
    <div id="tonight-objects">
      <ContentSection
        title={t("objects.tonight.title", { night })}
        note={t("objects.tonight.note", { night, city: t(`cities:${city.id}`) })}
      >
        <ul className="border-t border-foreground">
          {objects.map(({ id, constellation, view, bestTime, altitude, azimuth }) => (
            <li key={id} className="border-b py-3">
              <Link
                to={`${getCityPath(`/constellations/${constellation}`)}#notable-objects`}
                className="font-bold underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              >
                {t(`objects.items.${id}.name`)}
              </Link>{" "}
              <span className="text-sm text-muted-foreground">
                {t(`constellations:names.${constellation}`)}
              </span>
              <p className="mt-0.5 tabular-nums">
                {t(
                  altitude >= OVERHEAD_ALTITUDE
                    ? "objects.tonight.highestOverhead"
                    : "objects.tonight.highest",
                  {
                    time: formatTime(bestTime, locale, city.timeZone),
                    direction: t(`common:directions.${getDirectionKey(azimuth)}`),
                    altitude: Math.round(altitude),
                  },
                )}
                {locale === "en" && " "}
                {t(`objects.view.${view}`)}
              </p>
            </li>
          ))}
        </ul>
      </ContentSection>
    </div>
  );
}
